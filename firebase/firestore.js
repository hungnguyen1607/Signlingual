/**
 * Firestore Helper Functions
 * Handles all database operations for SignLingo
 */

import { db } from './firebaseConfig.js';
import {
    doc,
    getDoc,
    getDocs,
    setDoc,
    updateDoc,
    addDoc,
    collection,
    query,
    orderBy,
    serverTimestamp,
    increment,
    runTransaction
} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';

// ============================================
// USER & STATS
// ============================================

/**
 * Get user profile data
 */
export async function getUserProfile(uid) {
    try {
        const userDoc = await getDoc(doc(db, 'users', uid));
        if (userDoc.exists()) {
            return { success: true, data: userDoc.data() };
        }
        return { success: false, error: 'User not found' };
    } catch (error) {
        console.error('Error getting user profile:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Get user stats (XP, streak, etc.)
 */
export async function getUserStats(uid) {
    try {
        const statsDoc = await getDoc(doc(db, 'users', uid, 'stats', 'main'));
        if (statsDoc.exists()) {
            return { success: true, data: statsDoc.data() };
        }
        return { success: false, error: 'Stats not found' };
    } catch (error) {
        console.error('Error getting user stats:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Update user's daily goal
 */
export async function updateDailyGoal(uid, dailyGoal) {
    try {
        await updateDoc(doc(db, 'users', uid), { dailyGoal });
        return { success: true };
    } catch (error) {
        console.error('Error updating daily goal:', error);
        return { success: false, error: error.message };
    }
}

// ============================================
// LESSONS & SIGNS
// ============================================

/**
 * Get all lessons (ordered by orderIndex)
 */
export async function getLessons() {
    try {
        const lessonsQuery = query(
            collection(db, 'lessons'),
            orderBy('orderIndex')
        );
        const snapshot = await getDocs(lessonsQuery);
        const lessons = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        return { success: true, data: lessons };
    } catch (error) {
        console.error('Error getting lessons:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Get a single lesson with its signs
 */
export async function getLessonWithSigns(lessonId) {
    try {
        // Get lesson
        const lessonDoc = await getDoc(doc(db, 'lessons', lessonId));
        if (!lessonDoc.exists()) {
            return { success: false, error: 'Lesson not found' };
        }

        // Get signs for this lesson
        const signsSnapshot = await getDocs(
            collection(db, 'lessons', lessonId, 'signs')
        );
        const signs = signsSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        return {
            success: true,
            data: {
                id: lessonDoc.id,
                ...lessonDoc.data(),
                signs
            }
        };
    } catch (error) {
        console.error('Error getting lesson:', error);
        return { success: false, error: error.message };
    }
}

// ============================================
// PROGRESS & ATTEMPTS
// ============================================

/**
 * Get user's progress for all lessons
 */
export async function getUserProgress(uid) {
    try {
        const progressSnapshot = await getDocs(
            collection(db, 'users', uid, 'progress')
        );
        const progress = {};
        progressSnapshot.docs.forEach(doc => {
            progress[doc.id] = doc.data();
        });
        return { success: true, data: progress };
    } catch (error) {
        console.error('Error getting progress:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Record an attempt and update stats
 * This handles streak calculation
 */
export async function recordAttempt(uid, lessonId, signId, score) {
    try {
        // Get today's date string
        const today = new Date().toISOString().split('T')[0]; // "YYYY-MM-DD"

        // Use a transaction for safe concurrent updates
        await runTransaction(db, async (transaction) => {
            // Get current stats
            const statsRef = doc(db, 'users', uid, 'stats', 'main');
            const statsDoc = await transaction.get(statsRef);
            const stats = statsDoc.exists() ? statsDoc.data() : {
                streakCount: 0,
                lastActiveDate: null,
                lessonsCompleted: 0,
                signsLearned: 0
            };

            // Calculate new streak
            let newStreak = stats.streakCount || 0;
            const lastActive = stats.lastActiveDate;

            if (lastActive !== today) {
                const yesterday = new Date();
                yesterday.setDate(yesterday.getDate() - 1);
                const yesterdayStr = yesterday.toISOString().split('T')[0];

                if (lastActive === yesterdayStr) {
                    newStreak += 1; // Continue streak
                } else if (lastActive !== today) {
                    newStreak = 1; // Reset streak
                }
            }

            // Update stats
            transaction.set(statsRef, {
                streakCount: newStreak,
                lastActiveDate: today,
                lessonsCompleted: stats.lessonsCompleted || 0,
                signsLearned: stats.signsLearned || 0
            });

            // Update progress (best score)
            const progressRef = doc(db, 'users', uid, 'progress', lessonId);
            const progressDoc = await transaction.get(progressRef);
            const currentProgress = progressDoc.exists() ? progressDoc.data() : {
                completed: false,
                bestScore: 0
            };

            if (score > currentProgress.bestScore) {
                transaction.set(progressRef, {
                    ...currentProgress,
                    bestScore: score,
                    updatedAt: new Date()
                }, { merge: true });
            }
        });

        // Add attempt record (outside transaction for simplicity)
        await addDoc(collection(db, 'users', uid, 'attempts'), {
            lessonId,
            signId,
            score,
            createdAt: serverTimestamp()
        });

        // Check for new achievements
        const achievementResult = await checkAndAwardAchievements(uid);

        return {
            success: true,
            newAchievements: achievementResult.success ? achievementResult.newAchievements : []
        };
    } catch (error) {
        console.error('Error recording attempt:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Complete a lesson
 * @param {string} uid - User ID
 * @param {string} lessonId - Lesson ID
 * @param {number} avgScore - Average score for the lesson
 * @param {number} signsCount - Number of signs in the lesson
 */
export async function completeLesson(uid, lessonId, avgScore, signsCount = 0) {
    try {
        await runTransaction(db, async (transaction) => {
            // Update stats
            const statsRef = doc(db, 'users', uid, 'stats', 'main');
            const statsDoc = await transaction.get(statsRef);
            const stats = statsDoc.exists() ? statsDoc.data() : {
                lessonsCompleted: 0,
                signsLearned: 0
            };

            transaction.set(statsRef, {
                ...stats,
                lessonsCompleted: (stats.lessonsCompleted || 0) + 1,
                signsLearned: (stats.signsLearned || 0) + signsCount
            }, { merge: true });

            // Mark lesson as completed
            const progressRef = doc(db, 'users', uid, 'progress', lessonId);
            transaction.set(progressRef, {
                completed: true,
                bestScore: avgScore,
                completedAt: new Date(),
                updatedAt: new Date()
            }, { merge: true });
        });

        // Check for new achievements after updating stats
        const achievementResult = await checkAndAwardAchievements(uid);

        return {
            success: true,
            signsLearned: signsCount,
            newAchievements: achievementResult.success ? achievementResult.newAchievements : []
        };
    } catch (error) {
        console.error('Error completing lesson:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Get today's completed lessons count (for daily goal tracking)
 */
export async function getTodayLessonsCount(uid) {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const progressSnapshot = await getDocs(
            collection(db, 'users', uid, 'progress')
        );

        let count = 0;
        progressSnapshot.docs.forEach(doc => {
            const data = doc.data();
            if (data.completedAt) {
                const completedDate = data.completedAt.toDate ?
                    data.completedAt.toDate() : new Date(data.completedAt);
                if (completedDate >= today) {
                    count++;
                }
            }
        });

        return { success: true, count };
    } catch (error) {
        console.error('Error getting today lessons:', error);
        return { success: false, error: error.message };
    }
}

// ============================================
// WEEKLY PROGRESS (Bar Chart Data)
// ============================================

/**
 * Get weekly progress for the current week
 * Returns number of lessons completed for each day (Sun-Sat)
 * Based on completedAt timestamps in progress documents
 */
export async function getWeeklyProgress(uid) {
    try {
        // Get all user progress documents
        const progressSnapshot = await getDocs(
            collection(db, 'users', uid, 'progress')
        );

        // Get current week's date range
        const today = new Date();
        const weekStart = getWeekStartDate(today);
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekEnd.getDate() + 7);

        // Initialize week data
        const days = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
        const weekData = { sun: 0, mon: 0, tue: 0, wed: 0, thu: 0, fri: 0, sat: 0 };

        // Count lessons completed each day
        progressSnapshot.docs.forEach(docSnap => {
            const data = docSnap.data();
            if (data.completed && data.completedAt) {
                const completedDate = data.completedAt.toDate ?
                    data.completedAt.toDate() : new Date(data.completedAt);

                // Check if completion is within current week
                if (completedDate >= weekStart && completedDate < weekEnd) {
                    const dayName = days[completedDate.getDay()];
                    weekData[dayName]++;
                }
            }
        });

        return { success: true, data: weekData };
    } catch (error) {
        console.error('Error getting weekly progress:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Helper: Get the start of the current week (Sunday)
 */
function getWeekStartDate(date) {
    const d = new Date(date);
    const day = d.getDay();
    d.setDate(d.getDate() - day);
    d.setHours(0, 0, 0, 0);
    return d;
}

// ============================================
// TOTAL PROGRESS (Completion Ring)
// ============================================

/**
 * Get total progress percentage
 * Returns completed lessons / total lessons
 */
export async function getTotalProgress(uid) {
    try {
        // Get all lessons
        const lessonsResult = await getLessons();
        if (!lessonsResult.success) {
            return { success: false, error: 'Failed to get lessons' };
        }
        const totalLessons = lessonsResult.data.length;

        if (totalLessons === 0) {
            return { success: true, data: { completed: 0, total: 0, percentage: 0 } };
        }

        // Get user progress
        const progressResult = await getUserProgress(uid);
        if (!progressResult.success) {
            return { success: false, error: 'Failed to get progress' };
        }

        // Count completed lessons
        const completedLessons = Object.values(progressResult.data)
            .filter(p => p.completed).length;

        const percentage = Math.round((completedLessons / totalLessons) * 100);

        return {
            success: true,
            data: {
                completed: completedLessons,
                total: totalLessons,
                percentage
            }
        };
    } catch (error) {
        console.error('Error getting total progress:', error);
        return { success: false, error: error.message };
    }
}

// ============================================
// ACHIEVEMENTS
// ============================================

/**
 * Achievement definitions
 * Each achievement has an id, name, description, icon, and condition
 */
const ACHIEVEMENTS = [
    {
        id: 'first_sign',
        name: 'First Steps',
        description: 'Learn your first sign',
        icon: '👋',
        condition: (stats) => stats.signsLearned >= 1
    },
    {
        id: 'ten_signs',
        name: 'Getting Started',
        description: 'Learn 10 signs',
        icon: '🌟',
        condition: (stats) => stats.signsLearned >= 10
    },
    {
        id: 'fifty_signs',
        name: 'Sign Enthusiast',
        description: 'Learn 50 signs',
        icon: '🏆',
        condition: (stats) => stats.signsLearned >= 50
    },
    {
        id: 'hundred_signs',
        name: 'Sign Master',
        description: 'Learn 100 signs',
        icon: '👑',
        condition: (stats) => stats.signsLearned >= 100
    },
    {
        id: 'first_lesson',
        name: 'Lesson Complete',
        description: 'Complete your first lesson',
        icon: '📚',
        condition: (stats) => stats.lessonsCompleted >= 1
    },
    {
        id: 'five_lessons',
        name: 'Dedicated Learner',
        description: 'Complete 5 lessons',
        icon: '📖',
        condition: (stats) => stats.lessonsCompleted >= 5
    },
    {
        id: 'ten_lessons',
        name: 'Knowledge Seeker',
        description: 'Complete 10 lessons',
        icon: '🎓',
        condition: (stats) => stats.lessonsCompleted >= 10
    },
    {
        id: 'streak_3',
        name: 'On Fire',
        description: 'Reach a 3-day streak',
        icon: '🔥',
        condition: (stats) => stats.streakCount >= 3
    },
    {
        id: 'streak_7',
        name: 'Week Warrior',
        description: 'Reach a 7-day streak',
        icon: '⚡',
        condition: (stats) => stats.streakCount >= 7
    },
    {
        id: 'streak_30',
        name: 'Monthly Master',
        description: 'Reach a 30-day streak',
        icon: '💎',
        condition: (stats) => stats.streakCount >= 30
    }
];

/**
 * Get all available achievements with unlock status
 */
export async function getAchievements(uid) {
    try {
        // Get user's earned achievements
        const userDoc = await getDoc(doc(db, 'users', uid));
        const earnedIds = userDoc.exists() ? (userDoc.data().achievements || []) : [];

        // Get current stats for condition checking
        const statsResult = await getUserStats(uid);
        const stats = statsResult.success ? statsResult.data : {
            signsLearned: 0,
            lessonsCompleted: 0,
            streakCount: 0,
            xpTotal: 0
        };

        // Map achievements with earned status
        const achievements = ACHIEVEMENTS.map(achievement => ({
            id: achievement.id,
            name: achievement.name,
            description: achievement.description,
            icon: achievement.icon,
            earned: earnedIds.includes(achievement.id),
            canEarn: !earnedIds.includes(achievement.id) && achievement.condition(stats)
        }));

        return { success: true, data: achievements };
    } catch (error) {
        console.error('Error getting achievements:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Check and award any newly earned achievements
 * Call this after stats are updated
 */
export async function checkAndAwardAchievements(uid) {
    try {
        // Get current stats
        const statsResult = await getUserStats(uid);
        if (!statsResult.success) {
            return { success: false, error: 'Failed to get stats' };
        }
        const stats = statsResult.data;

        // Get currently earned achievements
        const userDoc = await getDoc(doc(db, 'users', uid));
        const earnedIds = userDoc.exists() ? (userDoc.data().achievements || []) : [];

        // Check for new achievements
        const newAchievements = [];
        for (const achievement of ACHIEVEMENTS) {
            if (!earnedIds.includes(achievement.id) && achievement.condition(stats)) {
                newAchievements.push(achievement.id);
            }
        }

        // Award new achievements
        if (newAchievements.length > 0) {
            const allAchievements = [...earnedIds, ...newAchievements];
            await updateDoc(doc(db, 'users', uid), {
                achievements: allAchievements
            });
        }

        // Return newly earned achievements with full details
        const awardedDetails = newAchievements.map(id => {
            const achievement = ACHIEVEMENTS.find(a => a.id === id);
            return {
                id: achievement.id,
                name: achievement.name,
                description: achievement.description,
                icon: achievement.icon
            };
        });

        return { success: true, newAchievements: awardedDetails };
    } catch (error) {
        console.error('Error checking achievements:', error);
        return { success: false, error: error.message };
    }
}
