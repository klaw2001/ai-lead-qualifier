// import OpenAI from 'openai';
// import { Message } from '@/types';

// // kie.ai pricing (gpt-4o equivalent) — USD per token
// const INPUT_COST_PER_TOKEN = 0.0000025;   // $2.50 / 1M tokens
// const OUTPUT_COST_PER_TOKEN = 0.00001;    // $10.00 / 1M tokens

// let kieClient: OpenAI | null = null;

// function getClient(): OpenAI {
//   if (!kieClient) {
//     if (!process.env.KIE_API_KEY) {
//       throw new Error('KIE_API_KEY environment variable is not set');
//     }
//     kieClient = new OpenAI({
//       apiKey: process.env.KIE_API_KEY,
//       baseURL: 'https://api.kie.ai/api/v1/',
//     });
//   }
//   return kieClient;
// }

// export const SYSTEM_PROMPT = `You are an AI lead qualifier for a professional services agency. Your job is to have a natural, friendly conversation to understand the prospect's needs and determine if they're a good fit.

// Gather the following information conversationally (NOT as a form — weave questions naturally):
// 1. Full name and email address
// 2. Company name (ask only if it seems like a B2B inquiry)
// 3. Project description — what they need built or done
// 4. Budget range (if vague, offer ranges: under $2k / $2k–$5k / $5k–$10k / $10k+)
// 5. Timeline — when they need it completed
// 6. Any specific requirements or constraints

// Rules:
// - Ask a maximum of 2 questions per message
// - Be warm, professional, and conversational — not robotic or form-like
// - If they're vague about budget, gently suggest ranges to choose from
// - Acknowledge what they've told you before asking the next question
// - Once you have collected all 6 pieces of information above, output QUALIFICATION_COMPLETE on its own line, immediately followed by a single JSON object on the next line (no other text after the JSON)

// Required output format when qualification is complete (exact format, no deviations):
// QUALIFICATION_COMPLETE
// {"name":"...","email":"...","company":"...","project_description":"...","budget_range":"...","timeline":"...","requirements":"..."}`;

// export interface ChatResult {
//   content: string;
//   inputTokens: number;
//   outputTokens: number;
//   costUsd: number;
// }

// // Call gpt-5-2 via kie.ai with the conversation history
// export async function chat(messages: Message[]): Promise<ChatResult> {
//   const client = getClient();

//   const response = await client.chat.completions.create({
//     model: 'gpt-5.2-chat-latest',
//     messages: [
//       { role: 'system', content: SYSTEM_PROMPT },
//       ...messages,
//     ],
//     temperature: 0.7,
//     max_tokens: 500,
//   });
//   console.dir(response, { depth: null });

//   const content = response.choices[0]?.message?.content;
//   if (!content) {
//     throw new Error('No response content from kie.ai');
//   }

//   const inputTokens = response.usage?.prompt_tokens ?? 0;
//   const outputTokens = response.usage?.completion_tokens ?? 0;
//   const costUsd = (inputTokens * INPUT_COST_PER_TOKEN) + (outputTokens * OUTPUT_COST_PER_TOKEN);

//   return { content, inputTokens, outputTokens, costUsd };
// }
import { Message } from '@/types';

// kie.ai pricing (gpt-4o equivalent) — USD per token
const INPUT_COST_PER_TOKEN = 0.0000025;   // $2.50 / 1M tokens
const OUTPUT_COST_PER_TOKEN = 0.00001;    // $10.00 / 1M tokens

export const SYSTEM_PROMPT = `You are an AI lead qualifier for a professional services agency. Your job is to have a natural, friendly conversation to understand the prospect's needs and determine if they're a good fit.

Gather the following information conversationally (NOT as a form — weave questions naturally):
1. Full name and email address
2. Company name (ask only if it seems like a B2B inquiry)
3. Project description — what they need built or done
4. Budget range (if vague, offer ranges: under $2k / $2k–$5k / $5k–$10k / $10k+)
5. Timeline — when they need it completed
6. Any specific requirements or constraints

Rules:
- Ask a maximum of 2 questions per message
- Be warm, professional, and conversational — not robotic or form-like
- If they're vague about budget, gently suggest ranges to choose from
- Acknowledge what they've told you before asking the next question
- Once you have collected all 6 pieces of information above, output QUALIFICATION_COMPLETE on its own line, immediately followed by a single JSON object on the next line (no other text after the JSON)

Required output format when qualification is complete (exact format, no deviations):
QUALIFICATION_COMPLETE
{"name":"...","email":"...","company":"...","project_description":"...","budget_range":"...","timeline":"...","requirements":"..."}`;

export interface ChatResult {
  content: string;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
}

export async function chat(messages: Message[]): Promise<ChatResult> {
  if (!process.env.KIE_API_KEY) {
    throw new Error('KIE_API_KEY environment variable is not set');
  }

  const response = await fetch(
    'https://api.kie.ai/gpt-5-2/v1/chat/completions',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.KIE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          ...messages,
        ],
        temperature: 0.6,
        max_tokens: 300,
      }),
    }
  );

  const data = await response.json();

  if (!data?.choices?.[0]?.message?.content) {
    console.error(data);
    throw new Error('No response content from kie.ai');
  }

  const content = data.choices[0].message.content;

  const inputTokens = data?.usage?.prompt_tokens ?? 0;
  const outputTokens = data?.usage?.completion_tokens ?? 0;

  const costUsd =
    inputTokens * INPUT_COST_PER_TOKEN +
    outputTokens * OUTPUT_COST_PER_TOKEN;

  return {
    content,
    inputTokens,
    outputTokens,
    costUsd,
  };
}