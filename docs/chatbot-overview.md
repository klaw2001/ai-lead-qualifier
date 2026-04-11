# AI Lead Qualification Chatbot — Overview

## What It Does

This chatbot acts as an automated sales qualifier for a professional services agency. Instead of a static contact form, prospects have a natural conversation with an AI that gathers everything needed to assess whether they are a good fit — and how urgently to follow up.

---

## Conversation Flow

The AI engages the visitor in a warm, friendly chat. It asks no more than two questions per message and acknowledges what the user has already shared before moving on. Over the course of the conversation it collects six pieces of information:

| # | Field | Example |
|---|-------|---------|
| 1 | Full name & email | "Jane Doe, jane@acme.com" |
| 2 | Company name (B2B only) | "Acme Corp" |
| 3 | Project description | "Need an e-commerce site rebuilt" |
| 4 | Budget range | Under $2k / $2k–$5k / $5k–$10k / $10k+ |
| 5 | Timeline | "ASAP", "within a month", "no rush" |
| 6 | Specific requirements or constraints | "Must integrate with Salesforce" |

Once all fields are collected the AI internally emits a `QUALIFICATION_COMPLETE` marker followed by a structured JSON object. This is never shown to the user — it is a signal the backend watches for.

---

## Lead Scoring

When qualification is detected, the backend calculates a score from **0 to 100** based on four signals:

| Signal | Max Points | Logic |
|--------|-----------|-------|
| Valid email format | 20 | Regex check |
| Budget tier | 30 | $10k+ → 30 pts, $5k–$10k → 20 pts, $2k–$5k → 10 pts |
| Timeline urgency | 25 | "ASAP/urgent" → 25 pts, "week/month/soon" → 15 pts |
| Field completeness | 25 | Proportional to how many of the 5 core fields are filled |

A score of **60 or above** is considered a hot lead.

---

## What Happens After Qualification

1. The full conversation and extracted lead data are saved to PostgreSQL.
2. The lead record is inserted with its score.
3. If the score is ≥ 60, a **webhook fires automatically** (fire-and-forget) to notify an external system — CRM, Slack, email service, etc. — configured via the `WEBHOOK_URL` environment variable.

---

## Admin Dashboard

A password-protected `/admin` page lets the team review every lead:

- See all conversations with their status (`in_progress` / `qualified`) and score.
- Click any lead to see the full conversation transcript and extracted fields.
- Token usage and estimated AI cost (`$`) are tracked per conversation.

---

## Tech Stack Summary

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js (App Router), React 19, Tailwind CSS 4 |
| AI model | GPT-5.2 via kie.ai API |
| Database | PostgreSQL (auto-initialised on first request) |
| Auth | httpOnly cookie checked against `ADMIN_PASSWORD` env var |

---

## Environment Variables

| Variable | Purpose |
|----------|---------|
| `KIE_API_KEY` | API key for the kie.ai LLM endpoint |
| `DATABASE_URL` | PostgreSQL connection string |
| `ADMIN_PASSWORD` | Password for the `/admin` dashboard |
| `WEBHOOK_URL` | Destination for hot-lead notifications (optional) |
| `NEXT_PUBLIC_APP_URL` | Public base URL of the app (defaults to `http://localhost:3000`) |
