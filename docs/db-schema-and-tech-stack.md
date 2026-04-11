# Database Schema & Tech Stack

## Database Schema

The database is **PostgreSQL**. Tables are created automatically on the first API request via `initDb()` in [lib/db.ts](../lib/db.ts) — no manual migration step required.

---

### `conversations`

Stores every chat session from the moment it begins.

| Column | Type | Default | Description |
|--------|------|---------|-------------|
| `id` | `UUID` | `gen_random_uuid()` | Primary key |
| `created_at` | `TIMESTAMP` | `NOW()` | When the conversation started |
| `messages` | `JSONB` | — | Full message history `[{ role, content }]` |
| `lead_data` | `JSONB` | `NULL` | Extracted lead fields (set on qualification) |
| `score` | `INTEGER` | `NULL` | Lead score 0–100 (set on qualification) |
| `status` | `TEXT` | `'in_progress'` | `'in_progress'` \| `'qualified'` |
| `input_tokens` | `INTEGER` | `0` | Cumulative prompt tokens used |
| `output_tokens` | `INTEGER` | `0` | Cumulative completion tokens used |
| `cost_usd` | `NUMERIC(10,6)` | `0` | Cumulative estimated cost in USD |

---

### `leads`

Created only when a conversation reaches `QUALIFICATION_COMPLETE`. One row per qualified lead.

| Column | Type | Default | Description |
|--------|------|---------|-------------|
| `id` | `UUID` | `gen_random_uuid()` | Primary key |
| `conversation_id` | `UUID` | — | Foreign key → `conversations.id` |
| `created_at` | `TIMESTAMP` | `NOW()` | When the lead was created |
| `name` | `TEXT` | `NULL` | Prospect's full name |
| `email` | `TEXT` | `NULL` | Prospect's email address |
| `company` | `TEXT` | `NULL` | Company name (B2B only) |
| `project_description` | `TEXT` | `NULL` | What they need built |
| `budget_range` | `TEXT` | `NULL` | Budget tier stated by prospect |
| `timeline` | `TEXT` | `NULL` | When they need it done |
| `score` | `INTEGER` | `NULL` | Lead score 0–100 |
| `sent_to_crm` | `BOOLEAN` | `FALSE` | Whether the webhook has fired |

---

### Relationships

```
conversations (1) ──── (0..1) leads
```

A conversation may have zero (still in progress) or one lead record.

---

## Tech Stack

### Runtime & Framework

| Technology | Version | Role |
|-----------|---------|------|
| Node.js | 20 | Server runtime |
| Next.js | 16.1.6 | Full-stack framework (App Router) |
| React | 19.2.3 | UI library |
| TypeScript | ^5 | Type safety across the entire codebase |

### Styling

| Technology | Version | Role |
|-----------|---------|------|
| Tailwind CSS | ^4 | Utility-first CSS |
| `@tailwindcss/postcss` | ^4 | PostCSS integration for Tailwind 4 |

### AI

| Technology | Version | Role |
|-----------|---------|------|
| kie.ai API | — | Hosts the GPT-5.2 model used for the conversation |
| `openai` npm package | ^6.27.0 | OpenAI-compatible SDK (used for type references) |

> The actual HTTP calls go to `https://api.kie.ai/gpt-5-2/v1/chat/completions` using a standard `fetch` with a `Bearer` token.

### Database

| Technology | Version | Role |
|-----------|---------|------|
| PostgreSQL | Any modern | Persistent storage for conversations and leads |
| `pg` | ^8.20.0 | Node.js PostgreSQL client |
| `@types/pg` | ^8.18.0 | TypeScript types for `pg` |

### Key Patterns

- **Singleton pool** — `lib/db.ts` creates one `pg.Pool` instance per Node process, reused across requests (pool max: 10 connections).
- **Auto-migration** — `initDb()` runs `CREATE TABLE IF NOT EXISTS` + `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` on every cold start, making deployment stateless.
- **JSONB for messages** — the full conversation array is stored as JSONB, avoiding a separate `messages` table and allowing arbitrary history length.
