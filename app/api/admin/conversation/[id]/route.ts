import { NextRequest, NextResponse } from 'next/server';
import { queryOne } from '@/lib/db';
import { Conversation, Lead } from '@/types';

function isAuthorized(req: NextRequest): boolean {
  const cookie = req.cookies.get('adminAuth')?.value;
  const adminPassword = process.env.ADMIN_PASSWORD;
  return !!adminPassword && cookie === adminPassword;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await params;

    const conversation = await queryOne<Conversation>(
      `SELECT * FROM conversations WHERE id = $1`,
      [id]
    );

    if (!conversation) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
    }

    // Also fetch associated lead record if it exists
    const lead = await queryOne<Lead>(
      `SELECT * FROM leads WHERE conversation_id = $1`,
      [id]
    );

    return NextResponse.json({ conversation, lead: lead ?? null });
  } catch (err) {
    console.error('Admin conversation detail error:', err);
    const message = err instanceof Error ? err.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
