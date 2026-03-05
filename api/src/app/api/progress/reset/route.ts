import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { authenticateRequest, unauthorized, serverError, handleOptions } from '@/lib/middleware';

export async function OPTIONS() {
  return handleOptions();
}

export async function POST(request: NextRequest) {
  try {
    const auth = authenticateRequest(request);
    if (!auth) {
      return unauthorized();
    }

    // delete all progress for this user
    await db.execute('DELETE FROM user_progress WHERE user_id = ?', [auth.userId]);

    // delete all attempts for this user
    await db.execute('DELETE FROM user_attempts WHERE user_id = ?', [auth.userId]);

    // reset user stats
    await db.execute(
      `UPDATE user_stats
       SET streak_count = 0, last_active_date = NULL, lessons_completed = 0, signs_learned = 0, xp_total = 0
       WHERE user_id = ?`,
      [auth.userId]
    );

    // clear achievements
    await db.execute(
      'UPDATE users SET achievements = ? WHERE id = ?',
      ['[]', auth.userId]
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Reset progress error:', error);
    return serverError('Failed to reset progress');
  }
}
