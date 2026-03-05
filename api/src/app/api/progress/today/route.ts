import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { authenticateRequest, unauthorized, serverError, handleOptions } from '@/lib/middleware';

interface CountResult {
  count: number;
}

export async function OPTIONS() {
  return handleOptions();
}

export async function GET(request: NextRequest) {
  try {
    const auth = authenticateRequest(request);
    if (!auth) {
      return unauthorized();
    }

    // get today's date boundaries
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // count lessons completed today
    const result = await db.queryOne<CountResult>(
      `SELECT COUNT(*) as count
       FROM user_progress
       WHERE user_id = ? AND completed = TRUE AND completed_at >= ? AND completed_at < ?`,
      [auth.userId, today.toISOString(), tomorrow.toISOString()]
    );

    return NextResponse.json({ count: result?.count || 0 });
  } catch (error) {
    console.error('Get today count error:', error);
    return serverError('Failed to get today count');
  }
}
