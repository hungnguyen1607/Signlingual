import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { authenticateRequest, unauthorized, serverError, handleOptions } from '@/lib/middleware';
import { User } from '@/types';

export async function OPTIONS() {
  return handleOptions();
}

export async function GET(request: NextRequest) {
  try {
    const auth = authenticateRequest(request);
    if (!auth) {
      return unauthorized();
    }

    // get user
    const user = await db.queryOne<User>(
      'SELECT uid, username, email, daily_goal, achievements, created_at FROM users WHERE uid = ?',
      [auth.uid]
    );

    if (!user) {
      return unauthorized('User not found');
    }

    // parse achievements from JSON string if needed
    let achievements: string[] = [];
    if (typeof user.achievements === 'string') {
      try {
        achievements = JSON.parse(user.achievements);
      } catch {
        achievements = [];
      }
    } else if (Array.isArray(user.achievements)) {
      achievements = user.achievements;
    }

    return NextResponse.json({
      uid: user.uid,
      username: user.username,
      email: user.email,
      dailyGoal: user.daily_goal,
      achievements,
      createdAt: user.created_at,
    });
  } catch (error) {
    console.error('Get current user error:', error);
    return serverError('Failed to get user');
  }
}
