import { NextRequest, NextResponse } from 'next/server';
import { initDb, query, queryOne } from '@/lib/db';
import { chat } from '@/lib/openai';
import { calculateLeadScore, parseQualificationData } from '@/lib/scoring';
import { ChatRequest, ChatResponse, Conversation, Lead } from '@/types';

// Trigger webhook asynchronously — fire and forget
async function triggerWebhook(leadId: string): Promise<void> {
  try {
    const webhookUrl = process.env.WEBHOOK_URL;
    if (!webhookUrl) return;

    await fetch(`${process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'}/api/webhook/send-lead`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ leadId }),
    });
  } catch (err) {
    console.error('Webhook trigger failed:', err);
  }
}

export async function POST(req: NextRequest): Promise<NextResponse<ChatResponse | { error: string }>> {
  try {
    // Ensure tables exist (idempotent)
    await initDb();

    const body = (await req.json()) as ChatRequest;
    const { messages, conversationId } = body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: 'messages array is required' }, { status: 400 });
    }

    // Call kie.ai (gpt-5-2) — returns content + token usage
    const { content: reply, inputTokens, outputTokens, costUsd } = await chat(messages);

    // Check for qualification completion marker
    const leadData = parseQualificationData(reply);
    const isQualified = leadData !== null;

    let convId = conversationId;

    if (isQualified && leadData) {
      const score = calculateLeadScore(leadData);
      const allMessages = [...messages, { role: 'assistant' as const, content: reply }];

      if (convId) {
        await query(
          `UPDATE conversations
           SET messages = $1,
               lead_data = $2,
               score = $3,
               status = 'qualified',
               input_tokens = COALESCE(input_tokens, 0) + $4,
               output_tokens = COALESCE(output_tokens, 0) + $5,
               cost_usd = COALESCE(cost_usd, 0) + $6
           WHERE id = $7`,
          [JSON.stringify(allMessages), JSON.stringify(leadData), score, inputTokens, outputTokens, costUsd, convId]
        );
      } else {
        const row = await queryOne<Conversation>(
          `INSERT INTO conversations (messages, lead_data, score, status, input_tokens, output_tokens, cost_usd)
           VALUES ($1, $2, $3, 'qualified', $4, $5, $6)
           RETURNING id`,
          [JSON.stringify(allMessages), JSON.stringify(leadData), score, inputTokens, outputTokens, costUsd]
        );
        convId = row!.id;
      }

      const lead = await queryOne<Lead>(
        `INSERT INTO leads (conversation_id, name, email, company, project_description, budget_range, timeline, score)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id`,
        [convId, leadData.name, leadData.email, leadData.company, leadData.project_description, leadData.budget_range, leadData.timeline, score]
      );

      if (score >= 60 && lead) {
        triggerWebhook(lead.id);
      }

      return NextResponse.json({
        reply,
        conversationId: convId!,
        qualificationComplete: true,
        leadData,
        score,
      });
    }

    // Conversation still in progress — accumulate tokens
    const allMessages = [...messages, { role: 'assistant' as const, content: reply }];

    if (convId) {
      await query(
        `UPDATE conversations
         SET messages = $1,
             input_tokens = COALESCE(input_tokens, 0) + $2,
             output_tokens = COALESCE(output_tokens, 0) + $3,
             cost_usd = COALESCE(cost_usd, 0) + $4
         WHERE id = $5`,
        [JSON.stringify(allMessages), inputTokens, outputTokens, costUsd, convId]
      );
    } else {
      const row = await queryOne<Conversation>(
        `INSERT INTO conversations (messages, status, input_tokens, output_tokens, cost_usd)
         VALUES ($1, 'in_progress', $2, $3, $4)
         RETURNING id`,
        [JSON.stringify(allMessages), inputTokens, outputTokens, costUsd]
      );
      convId = row!.id;
    }

    return NextResponse.json({ reply, conversationId: convId! });
  } catch (err) {
    console.error('Chat API error:', err);
    const message = err instanceof Error ? err.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
