import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { authenticateRequest, unauthorized, notFound, serverError, handleOptions } from '@/lib/middleware';
import { User, UserStats } from '@/types';

export async function OPTIONS() {
  return handleOptions();
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ uid: string }> }
) {
  try {
    const auth = authenticateRequest(request);
    if (!auth) {
      return unauthorized();
    }

    const { uid } = await params;

    // only allow users to access their own stats
    if (auth.uid !== uid) {
      return unauthorized('Cannot access other users stats');
    }

    // get user ID
    const user = await db.queryOne<User>(
      'SELECT id FROM users WHERE uid = ?',
      [uid]
    );

    if (!user) {
      return notFound('User not found');
    }

    // get stats
    const stats = await db.queryOne<UserStats>(
      'SELECT xp_total, streak_count, last_active_date, lessons_completed, signs_learned FROM user_stats WHERE user_id = ?',
      [user.id]
    );

    if (!stats) {
      // return default stats if not found
      return NextResponse.json({
        xpTotal: 0,
        streakCount: 0,
        lastActiveDate: null,
        lessonsCompleted: 0,
        signsLearned: 0,
      });
    }

    return NextResponse.json({
      xpTotal: stats.xp_total,
      streakCount: stats.streak_count,
      lastActiveDate: stats.last_active_date,
      lessonsCompleted: stats.lessons_completed,
      signsLearned: stats.signs_learned,
    });
  } catch (error) {
    console.error('Get stats error:', error);
    return serverError('Failed to get stats');
  }
}
