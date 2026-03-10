// Core message type matching OpenAI chat format
export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

// Structured lead data extracted from conversation
export interface LeadData {
  name: string;
  email: string;
  company: string;
  project_description: string;
  budget_range: string;
  timeline: string;
  requirements: string;
}

// Full conversation record (matches DB schema)
export interface Conversation {
  id: string;
  created_at: string;
  messages: Message[];
  lead_data: LeadData | null;
  score: number | null;
  status: 'in_progress' | 'qualified' | 'disqualified';
  input_tokens: number | null;
  output_tokens: number | null;
  cost_usd: number | null;
}

// Lead record (matches DB schema)
export interface Lead {
  id: string;
  conversation_id: string;
  created_at: string;
  name: string | null;
  email: string | null;
  company: string | null;
  project_description: string | null;
  budget_range: string | null;
  timeline: string | null;
  score: number | null;
  sent_to_crm: boolean;
}

// Chat API request body
export interface ChatRequest {
  conversationId?: string;
  messages: Message[];
}

// Chat API response
export interface ChatResponse {
  reply: string;
  conversationId: string;
  qualificationComplete?: boolean;
  leadData?: LeadData;
  score?: number;
}

// Admin conversation list item (summary view)
export interface ConversationSummary {
  id: string;
  created_at: string;
  lead_name: string | null;
  lead_email: string | null;
  score: number | null;
  status: string;
  input_tokens: number | null;
  output_tokens: number | null;
  cost_usd: number | null;
}
