// user types
export interface User {
  id: number;
  uid: string;
  username: string;
  email: string;
  password_hash: string;
  google_id: string | null;
  github_id: string | null;
  avatar_url: string | null;
  daily_goal: number;
  achievements: string[];
  created_at: Date;
}

export interface UserStats {
  id: number;
  user_id: number;
  xp_total: number;
  streak_count: number;
  last_active_date: string | null;
  lessons_completed: number;
  signs_learned: number;
}

// lesson types
export interface Lesson {
  id: number;
  lesson_key: string;
  title: string;
  description: string;
  difficulty: 'easy' | 'medium' | 'hard';
  order_index: number;
}

export interface Sign {
  id: number;
  lesson_id: number;
  sign_key: string;
  keyword: string;
  hint: string;
  demo_url: string | null;
  order_index: number;
}

export interface LessonWithSigns extends Lesson {
  signs: Sign[];
}

// progress types
export interface UserProgress {
  id: number;
  user_id: number;
  lesson_id: number;
  completed: boolean;
  best_score: number;
  completed_at: Date | null;
}

export interface UserAttempt {
  id: number;
  user_id: number;
  lesson_id: number;
  sign_id: number;
  score: number;
  created_at: Date;
}

// auth types
export interface JWTPayload {
  uid: string;
  userId: number;
  iat?: number;
  exp?: number;
}

export interface RefreshToken {
  id: number;
  user_id: number;
  token_hash: string;
  expires_at: Date;
  created_at: Date;
}

// api response types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface AuthResponse {
  accessToken: string;
  user: {
    uid: string;
    email: string;
    username: string;
  };
}

export interface UserProfile {
  uid: string;
  username: string;
  email: string;
  dailyGoal: number;
  achievements: string[];
  createdAt: Date;
}

export interface WeeklyProgress {
  sun: number;
  mon: number;
  tue: number;
  wed: number;
  thu: number;
  fri: number;
  sat: number;
}

// achievement definition
export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  earned: boolean;
}

export const ACHIEVEMENT_DEFINITIONS = [
  { id: 'first_sign', name: 'First Steps', description: 'Learn your first sign', icon: '👋', threshold: { signsLearned: 1 } },
  { id: 'ten_signs', name: 'Getting Started', description: 'Learn 10 signs', icon: '🌟', threshold: { signsLearned: 10 } },
  { id: 'fifty_signs', name: 'Sign Enthusiast', description: 'Learn 50 signs', icon: '🏆', threshold: { signsLearned: 50 } },
  { id: 'hundred_signs', name: 'Sign Master', description: 'Learn 100 signs', icon: '👑', threshold: { signsLearned: 100 } },
  { id: 'first_lesson', name: 'Lesson Complete', description: 'Complete your first lesson', icon: '📚', threshold: { lessonsCompleted: 1 } },
  { id: 'five_lessons', name: 'Dedicated Learner', description: 'Complete 5 lessons', icon: '📖', threshold: { lessonsCompleted: 5 } },
  { id: 'ten_lessons', name: 'Knowledge Seeker', description: 'Complete 10 lessons', icon: '🎓', threshold: { lessonsCompleted: 10 } },
  { id: 'streak_3', name: 'On Fire', description: 'Reach a 3-day streak', icon: '🔥', threshold: { streakCount: 3 } },
  { id: 'streak_7', name: 'Week Warrior', description: 'Reach a 7-day streak', icon: '⚡', threshold: { streakCount: 7 } },
  { id: 'streak_30', name: 'Monthly Master', description: 'Reach a 30-day streak', icon: '💎', threshold: { streakCount: 30 } },
];
