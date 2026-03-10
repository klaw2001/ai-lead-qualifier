import { NextRequest, NextResponse } from 'next/server';
import { query, queryOne } from '@/lib/db';
import { Lead } from '@/types';

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const { leadId } = (await req.json()) as { leadId: string };

    if (!leadId) {
      return NextResponse.json({ error: 'leadId is required' }, { status: 400 });
    }

    const webhookUrl = process.env.WEBHOOK_URL;
    if (!webhookUrl) {
      return NextResponse.json({ error: 'WEBHOOK_URL is not configured' }, { status: 503 });
    }

    // Fetch the lead record
    const lead = await queryOne<Lead>(
      `SELECT * FROM leads WHERE id = $1`,
      [leadId]
    );

    if (!lead) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
    }

    // POST lead data to external webhook (Make.com / n8n)
    const webhookResponse = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'AI-Lead-Qualifier/1.0',
      },
      body: JSON.stringify({
        event: 'lead.qualified',
        timestamp: new Date().toISOString(),
        lead: {
          id: lead.id,
          conversation_id: lead.conversation_id,
          name: lead.name,
          email: lead.email,
          company: lead.company,
          project_description: lead.project_description,
          budget_range: lead.budget_range,
          timeline: lead.timeline,
          score: lead.score,
          created_at: lead.created_at,
        },
      }),
    });

    const success = webhookResponse.ok;

    if (success) {
      // Mark lead as sent to CRM
      await query(
        `UPDATE leads SET sent_to_crm = TRUE WHERE id = $1`,
        [leadId]
      );
    }

    console.log(`Webhook ${success ? 'succeeded' : 'failed'} for lead ${leadId} — status ${webhookResponse.status}`);

    return NextResponse.json({
      success,
      leadId,
      webhookStatus: webhookResponse.status,
    });
  } catch (err) {
    console.error('Webhook send-lead error:', err);
    const message = err instanceof Error ? err.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
