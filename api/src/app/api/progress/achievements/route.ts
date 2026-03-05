import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { authenticateRequest, unauthorized, serverError, handleOptions } from '@/lib/middleware';
import { User, ACHIEVEMENT_DEFINITIONS, Achievement } from '@/types';

export async function OPTIONS() {
  return handleOptions();
}

export async function GET(request: NextRequest) {
  try {
    const auth = authenticateRequest(request);
    if (!auth) {
      return unauthorized();
    }

    // get user's earned achievements
    const user = await db.queryOne<User>(
      'SELECT achievements FROM users WHERE id = ?',
      [auth.userId]
    );

    let earnedIds: string[] = [];
    if (user?.achievements) {
      if (typeof user.achievements === 'string') {
        try {
          earnedIds = JSON.parse(user.achievements);
        } catch {
          earnedIds = [];
        }
      } else if (Array.isArray(user.achievements)) {
        earnedIds = user.achievements;
      }
    }

    // build full achievement list with earned status
    const achievements: Achievement[] = ACHIEVEMENT_DEFINITIONS.map(def => ({
      id: def.id,
      name: def.name,
      description: def.description,
      icon: def.icon,
      earned: earnedIds.includes(def.id),
    }));

    return NextResponse.json(achievements);
  } catch (error) {
    console.error('Get achievements error:', error);
    return serverError('Failed to get achievements');
  }
}
