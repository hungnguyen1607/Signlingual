import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { authenticateRequest, unauthorized, badRequest, serverError, handleOptions } from '@/lib/middleware';
import { Lesson, UserStats, User, ACHIEVEMENT_DEFINITIONS } from '@/types';

export async function OPTIONS() {
  return handleOptions();
}

export async function POST(request: NextRequest) {
  try {
    const auth = authenticateRequest(request);
    if (!auth) {
      return unauthorized();
    }

    const { lessonId, signId, score } = await request.json();

    if (!lessonId || !signId || score === undefined) {
      return badRequest('lessonId, signId, and score are required');
    }

    // find lesson by lesson_key
    const lesson = await db.queryOne<Lesson>(
      'SELECT id FROM lessons WHERE lesson_key = ?',
      [lessonId]
    );

    const lessonDbId = lesson?.id || parseInt(lessonId);

    // record the attempt
    await db.execute(
      'INSERT INTO user_attempts (user_id, lesson_id, sign_id, score) VALUES (?, ?, ?, ?)',
      [auth.userId, lessonDbId, signId, score]
    );

    // update streak and last active date
    const today = new Date().toISOString().split('T')[0];

    await db.execute(
      `INSERT INTO user_stats (user_id, streak_count, last_active_date)
       VALUES (?, 1, ?)
       ON DUPLICATE KEY UPDATE
         streak_count = CASE
           WHEN last_active_date = DATE_SUB(?, INTERVAL 1 DAY) THEN streak_count + 1
           WHEN last_active_date = ? THEN streak_count
           ELSE 1
         END,
         last_active_date = ?`,
      [auth.userId, today, today, today, today]
    );

    // update best score in progress if higher
    await db.execute(
      `INSERT INTO user_progress (user_id, lesson_id, best_score)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE
         best_score = GREATEST(best_score, ?)`,
      [auth.userId, lessonDbId, score, score]
    );

    // check for new achievements
    const newAchievements = await checkAchievements(auth.userId);

    return NextResponse.json({
      success: true,
      newAchievements,
    });
  } catch (error) {
    console.error('Record attempt error:', error);
    return serverError('Failed to record attempt');
  }
}

async function checkAchievements(userId: number): Promise<{ id: string; name: string; description: string; icon: string }[]> {
  try {
    // get user stats
    const stats = await db.queryOne<UserStats>(
      'SELECT streak_count, lessons_completed, signs_learned FROM user_stats WHERE user_id = ?',
      [userId]
    );

    if (!stats) return [];

    // get current achievements
    const user = await db.queryOne<User>(
      'SELECT achievements FROM users WHERE id = ?',
      [userId]
    );

    let currentAchievements: string[] = [];
    if (user?.achievements) {
      if (typeof user.achievements === 'string') {
        try {
          currentAchievements = JSON.parse(user.achievements);
        } catch {
          currentAchievements = [];
        }
      } else if (Array.isArray(user.achievements)) {
        currentAchievements = user.achievements;
      }
    }

    // check for new achievements
    const newAchievements: { id: string; name: string; description: string; icon: string }[] = [];

    for (const def of ACHIEVEMENT_DEFINITIONS) {
      if (currentAchievements.includes(def.id)) continue;

      const threshold = def.threshold as { signsLearned?: number; lessonsCompleted?: number; streakCount?: number };
      let earned = false;

      if (threshold.signsLearned && stats.signs_learned >= threshold.signsLearned) earned = true;
      if (threshold.lessonsCompleted && stats.lessons_completed >= threshold.lessonsCompleted) earned = true;
      if (threshold.streakCount && stats.streak_count >= threshold.streakCount) earned = true;

      if (earned) {
        newAchievements.push({
          id: def.id,
          name: def.name,
          description: def.description,
          icon: def.icon,
        });
        currentAchievements.push(def.id);
      }
    }

    // save new achievements
    if (newAchievements.length > 0) {
      await db.execute(
        'UPDATE users SET achievements = ? WHERE id = ?',
        [JSON.stringify(currentAchievements), userId]
      );
    }

    return newAchievements;
  } catch (error) {
    console.error('Check achievements error:', error);
    return [];
  }
}
