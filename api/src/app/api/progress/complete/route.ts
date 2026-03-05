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

    const { lessonId, avgScore, signsCount = 0 } = await request.json();

    if (!lessonId || avgScore === undefined) {
      return badRequest('lessonId and avgScore are required');
    }

    // find lesson by lesson_key
    const lesson = await db.queryOne<Lesson>(
      'SELECT id FROM lessons WHERE lesson_key = ?',
      [lessonId]
    );

    const lessonDbId = lesson?.id || parseInt(lessonId);

    // mark lesson as completed
    await db.execute(
      `INSERT INTO user_progress (user_id, lesson_id, completed, best_score, completed_at)
       VALUES (?, ?, TRUE, ?, NOW())
       ON DUPLICATE KEY UPDATE
         completed = TRUE,
         best_score = GREATEST(best_score, ?),
         completed_at = COALESCE(completed_at, NOW())`,
      [auth.userId, lessonDbId, avgScore, avgScore]
    );

    // update user stats
    await db.execute(
      `INSERT INTO user_stats (user_id, lessons_completed, signs_learned)
       VALUES (?, 1, ?)
       ON DUPLICATE KEY UPDATE
         lessons_completed = lessons_completed + 1,
         signs_learned = signs_learned + ?`,
      [auth.userId, signsCount, signsCount]
    );

    // calculate XP gain (10 XP per sign, bonus for high scores)
    const xpGain = signsCount * 10 + (avgScore >= 90 ? 50 : avgScore >= 70 ? 25 : 0);

    await db.execute(
      'UPDATE user_stats SET xp_total = xp_total + ? WHERE user_id = ?',
      [xpGain, auth.userId]
    );

    // check for new achievements
    const newAchievements = await checkAchievements(auth.userId);

    return NextResponse.json({
      success: true,
      signsLearned: signsCount,
      xpGain,
      newAchievements,
    });
  } catch (error) {
    console.error('Complete lesson error:', error);
    return serverError('Failed to complete lesson');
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
