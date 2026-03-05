import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { authenticateRequest, unauthorized, serverError, handleOptions } from '@/lib/middleware';
import { UserProgress, Lesson } from '@/types';

interface ProgressWithLesson extends UserProgress {
  lesson_key: string;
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

    // get all progress for this user with lesson keys
    const progress = await db.query<ProgressWithLesson>(
      `SELECT up.*, l.lesson_key
       FROM user_progress up
       JOIN lessons l ON up.lesson_id = l.id
       WHERE up.user_id = ?`,
      [auth.userId]
    );

    // transform to an object keyed by lesson_key (matching firebase structure)
    const progressMap: Record<string, { completed: boolean; bestScore: number; completedAt?: string }> = {};

    for (const p of progress) {
      progressMap[p.lesson_key] = {
        completed: p.completed,
        bestScore: p.best_score,
        completedAt: p.completed_at?.toISOString(),
      };
    }

    return NextResponse.json(progressMap);
  } catch (error) {
    console.error('Get progress error:', error);
    return serverError('Failed to get progress');
  }
}
