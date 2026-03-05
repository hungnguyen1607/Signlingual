import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { authenticateRequest, unauthorized, serverError, handleOptions } from '@/lib/middleware';
import { WeeklyProgress } from '@/types';

interface CompletedLesson {
  completed_at: Date;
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

    // get the start and end of the current week (Sunday to Saturday)
    const today = new Date();
    const dayOfWeek = today.getDay();
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - dayOfWeek);
    weekStart.setHours(0, 0, 0, 0);

    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 7);

    // get completed lessons for this week
    const completedLessons = await db.query<CompletedLesson>(
      `SELECT completed_at
       FROM user_progress
       WHERE user_id = ? AND completed = TRUE AND completed_at >= ? AND completed_at < ?`,
      [auth.userId, weekStart.toISOString(), weekEnd.toISOString()]
    );

    // initialize week data
    const weekData: WeeklyProgress = {
      sun: 0,
      mon: 0,
      tue: 0,
      wed: 0,
      thu: 0,
      fri: 0,
      sat: 0,
    };

    const dayNames: (keyof WeeklyProgress)[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

    // count lessons per day
    for (const lesson of completedLessons) {
      const completedDate = new Date(lesson.completed_at);
      const dayIndex = completedDate.getDay();
      weekData[dayNames[dayIndex]]++;
    }

    return NextResponse.json(weekData);
  } catch (error) {
    console.error('Get weekly progress error:', error);
    return serverError('Failed to get weekly progress');
  }
}
