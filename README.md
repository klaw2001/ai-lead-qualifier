# AI Lead Qualification & CRM Auto-Sync System

A production-ready Next.js chatbot that qualifies leads through natural conversation, scores them, stores everything in PostgreSQL, and auto-syncs qualified leads to your CRM via webhook.

## Features

- **Conversational AI** — GPT-4o asks natural follow-up questions to gather lead info
- **Lead Scoring** — 0–100 score based on budget, timeline, email validity, and completeness
- **PostgreSQL Storage** — Full conversation history + structured lead data
- **Webhook CRM Sync** — Auto-POSTs qualified leads (score ≥ 60) to Make.com / n8n / Zapier
- **Admin Dashboard** — View all conversations, filter by score/date, drill into full history

## Quick Start

### 1. Clone & Install

```bash
git clone <your-repo>
cd ai-lead-qualification
npm install
```

### 2. Environment Variables

```bash
cp .env.local.example .env.local
```

Edit `.env.local` and fill in:

| Variable | Description |
|----------|-------------|
| `OPENAI_API_KEY` | Your OpenAI API key |
| `DATABASE_URL` | PostgreSQL connection string |
| `WEBHOOK_URL` | Make.com / n8n webhook URL (optional) |
| `ADMIN_PASSWORD` | Password for `/admin` dashboard |
| `NEXT_PUBLIC_APP_URL` | Your app's URL (default: `http://localhost:3000`) |

### 3. Set Up PostgreSQL

The app auto-creates tables on first request. You just need an empty PostgreSQL database.

**Option A — Local (via psql):**
```bash
createdb lead_qualifier
# Then set: DATABASE_URL=postgresql://postgres:password@localhost:5432/lead_qualifier
```

**Option B — Vercel Postgres:**
1. Go to your Vercel project → Storage → Create Database
2. Copy the `DATABASE_URL` from the `.env.local` tab

**Option C — Supabase / Neon / Railway:**
Create a project, copy the connection string.

### 4. Run Locally

```bash
npm run dev
```

- Chatbot: [http://localhost:3000](http://localhost:3000)
- Admin: [http://localhost:3000/admin](http://localhost:3000/admin)

---

## Project Structure

```
/app
  /page.tsx                        — Chat interface (main chatbot)
  /admin/page.tsx                  — Admin dashboard
  /api
    /chat/route.ts                 — Main chat endpoint (POST)
    /webhook/send-lead/route.ts    — CRM webhook trigger (POST)
    /admin
      /login/route.ts              — Admin auth (POST)
      /conversations/route.ts      — List conversations (GET)
      /conversation/[id]/route.ts  — Single conversation (GET)
/lib
  /db.ts                           — PostgreSQL client + initDb()
  /openai.ts                       — OpenAI client + system prompt
  /scoring.ts                      — Lead scoring + data extraction
/components
  /ChatMessage.tsx                 — Message bubble + typing indicator
  /ChatInput.tsx                   — Input textarea + send button
  /ConversationTable.tsx           — Admin sortable table
/types
  /index.ts                        — All shared TypeScript types
```

---

## Lead Scoring

| Signal | Points |
|--------|--------|
| Valid email format | 20 |
| Budget $10k+ | 30 |
| Budget $5k–$10k | 20 |
| Budget $2k–$5k | 10 |
| Timeline: ASAP/urgent | 25 |
| Timeline: weeks/months | 15 |
| All 5 key fields filled | up to 25 |
| **Maximum** | **100** |

Leads scoring **≥ 60** automatically trigger the CRM webhook.

---

## Webhook Payload

When a qualified lead is detected, a POST request is sent to `WEBHOOK_URL`:

```json
{
  "event": "lead.qualified",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "lead": {
    "id": "uuid",
    "conversation_id": "uuid",
    "name": "John Smith",
    "email": "john@example.com",
    "company": "Acme Corp",
    "project_description": "Need an e-commerce website",
    "budget_range": "$5k–$10k",
    "timeline": "2 weeks",
    "score": 85,
    "created_at": "2024-01-15T10:30:00.000Z"
  }
}
```

### Make.com / n8n Setup
1. Create a new scenario/workflow with a Webhook trigger
2. Copy the webhook URL into `WEBHOOK_URL` in your `.env.local`
3. Map the lead fields to your CRM (HubSpot, Salesforce, Airtable, etc.)

---

## Admin Dashboard

Visit `/admin` and enter your `ADMIN_PASSWORD`.

- View all conversations sorted by date
- Score badges: 🟢 ≥60 (qualified) · 🟡 30–59 · 🔴 <30
- Filter by score range and date
- Click any row to see the full chat transcript + extracted lead data
- See CRM sync status per lead

---

## Deployment to Vercel

```bash
npm run build   # Verify no errors first
```

1. Push to GitHub
2. Import repo at [vercel.com](https://vercel.com)
3. Add environment variables in Vercel Dashboard → Settings → Environment Variables
4. Deploy

> **Tip:** Use Vercel Postgres for zero-config database setup.

---

## Test Conversation

1. Open the chatbot at `/`
2. Type: `"I need a website built"`
3. Answer questions: name, email, company, project description, budget ($5k–$10k), timeline (2 weeks)
4. Bot outputs qualification complete — score should be ~85
5. Check `/admin` — conversation appears with score and lead data
6. If `WEBHOOK_URL` is set, check your Make.com/n8n dashboard for the payload

---

## Database Schema

```sql
CREATE TABLE conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMP DEFAULT NOW(),
  messages JSONB NOT NULL,
  lead_data JSONB,
  score INTEGER,
  status TEXT DEFAULT 'in_progress'
);

CREATE TABLE leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID REFERENCES conversations(id),
  created_at TIMESTAMP DEFAULT NOW(),
  name TEXT,
  email TEXT,
  company TEXT,
  project_description TEXT,
  budget_range TEXT,
  timeline TEXT,
  score INTEGER,
  sent_to_crm BOOLEAN DEFAULT FALSE
);
```
