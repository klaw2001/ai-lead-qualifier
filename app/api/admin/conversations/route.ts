import { NextRequest, NextResponse } from 'next/server';
import { initDb, query } from '@/lib/db';
import { ConversationSummary } from '@/types';

// Verify admin auth via cookie
function isAuthorized(req: NextRequest): boolean {
  const cookie = req.cookies.get('adminAuth')?.value;
  const adminPassword = process.env.ADMIN_PASSWORD;
  return !!adminPassword && cookie === adminPassword;
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    await initDb();

    const { searchParams } = new URL(req.url);
    const minScore = searchParams.get('minScore');
    const maxScore = searchParams.get('maxScore');
    const from = searchParams.get('from');
    const to = searchParams.get('to');

    // Build dynamic WHERE clauses
    const conditions: string[] = [];
    const params: unknown[] = [];
    let idx = 1;

    if (minScore !== null) {
      conditions.push(`score >= $${idx++}`);
      params.push(parseInt(minScore, 10));
    }
    if (maxScore !== null) {
      conditions.push(`score <= $${idx++}`);
      params.push(parseInt(maxScore, 10));
    }
    if (from) {
      conditions.push(`created_at >= $${idx++}`);
      params.push(new Date(from));
    }
    if (to) {
      conditions.push(`created_at <= $${idx++}`);
      params.push(new Date(to + 'T23:59:59'));
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const rows = await query<ConversationSummary>(
      `SELECT
        id,
        created_at,
        lead_data->>'name'  AS lead_name,
        lead_data->>'email' AS lead_email,
        score,
        status,
        input_tokens,
        output_tokens,
        cost_usd
       FROM conversations
       ${whereClause}
       ORDER BY created_at DESC
       LIMIT 100`,
      params
    );

    return NextResponse.json({ conversations: rows });
  } catch (err) {
    console.error('Admin conversations error:', err);
    const message = err instanceof Error ? err.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
