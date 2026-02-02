import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js';
import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    updateProfile,
    EmailAuthProvider,
    reauthenticateWithCredential,
    deleteUser,
    updatePassword
} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js';
import {
    getFirestore,
    doc,
    getDoc,
    getDocs,
    setDoc,
    updateDoc,
    addDoc,
    deleteDoc,
    collection,
    query,
    orderBy,
    serverTimestamp,
    runTransaction
} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';

const firebaseConfig = {
    apiKey: "AIzaSyCrqBwYz3whsntcxodh_2XSN9lT2m2Ying",
    authDomain: "signlingo-2a4a6.firebaseapp.com",
    projectId: "signlingo-2a4a6",
    storageBucket: "signlingo-2a4a6.firebasestorage.app",
    messagingSenderId: "197137457470",
    appId: "1:197137457470:web:1bb2646e3f0f96d22c8c6f"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export { auth, db };

export const Auth = {
    getUser() {
        return auth.currentUser;
    },

    isLoggedIn() {
        return !!auth.currentUser;
    },

    async register(email, password, username) {
        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;

            await setDoc(doc(db, 'users', user.uid), {
                username: username,
                email: email,
                createdAt: serverTimestamp(),
                dailyGoal: 1
            });

            await updateProfile(user, { displayName: username });

            await setDoc(doc(db, 'users', user.uid, 'stats', 'main'), {
                streakCount: 1,
                lastActiveDate: new Date().toISOString().split('T')[0],
                lessonsCompleted: 0,
                signsLearned: 0
            });

            return { success: true, user };
        } catch (error) {
            return { success: false, error: error.message };
        }
    },

    async login(email, password) {
        try {
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            return { success: true, user: userCredential.user };
        } catch (error) {
            return { success: false, error: error.message };
        }
    },

    async logout() {
        try {
            await signOut(auth);
            window.location.href = 'index.html';
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    },

    onAuthChange(callback) {
        return onAuthStateChanged(auth, callback);
    },

    waitForAuth() {
        return new Promise((resolve) => {
            const unsubscribe = onAuthStateChanged(auth, (user) => {
                unsubscribe();
                resolve(user);
            });
        });
    },

    async changePassword(currentPassword, newPassword) {
        try {
            const user = auth.currentUser;
            if (!user || !user.email) {
                return { success: false, error: 'No user logged in' };
            }

            const credential = EmailAuthProvider.credential(user.email, currentPassword);
            await reauthenticateWithCredential(user, credential);

            await updatePassword(user, newPassword);
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    },

    async deleteAccount(password) {
        try {
            const user = auth.currentUser;
            if (!user || !user.email) {
                return { success: false, error: 'No user logged in' };
            }

            const credential = EmailAuthProvider.credential(user.email, password);
            await reauthenticateWithCredential(user, credential);

            localStorage.clear();
            sessionStorage.clear();

            await deleteUser(user);

            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }
};

export const DB = {
    async getUserProfile(uid) {
        try {
            const userDoc = await getDoc(doc(db, 'users', uid));
            return userDoc.exists() ? userDoc.data() : null;
        } catch (error) {
            return null;
        }
    },

    async getUserStats(uid) {
        try {
            const statsDoc = await getDoc(doc(db, 'users', uid, 'stats', 'main'));
            return statsDoc.exists() ? statsDoc.data() : {
                streakCount: 0,
                lastActiveDate: null,
                lessonsCompleted: 0,
                signsLearned: 0
            };
        } catch (error) {
            return null;
        }
    },

    async updateUserSettings(uid, settings) {
        try {
            await updateDoc(doc(db, 'users', uid), settings);
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    },

    async getLessons() {
        try {
            const lessonsQuery = query(collection(db, 'lessons'), orderBy('orderIndex'));
            const snapshot = await getDocs(lessonsQuery);
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } catch (error) {
            return [];
        }
    },

    async getLessonWithSigns(lessonId) {
        try {
            const lessonDoc = await getDoc(doc(db, 'lessons', lessonId));
            if (!lessonDoc.exists()) return null;

            const signsSnapshot = await getDocs(collection(db, 'lessons', lessonId, 'signs'));
            const signs = signsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

            return { id: lessonDoc.id, ...lessonDoc.data(), signs };
        } catch (error) {
            return null;
        }
    },

    async getUserProgress(uid) {
        try {
            const progressSnapshot = await getDocs(collection(db, 'users', uid, 'progress'));
            const progress = {};
            progressSnapshot.docs.forEach(doc => {
                progress[doc.id] = doc.data();
            });
            return progress;
        } catch (error) {
            return {};
        }
    },

    async recordAttempt(uid, lessonId, signId, score) {
        try {
            const today = new Date().toISOString().split('T')[0];

            await runTransaction(db, async (transaction) => {
                const statsRef = doc(db, 'users', uid, 'stats', 'main');
                const statsDoc = await transaction.get(statsRef);
                const stats = statsDoc.exists() ? statsDoc.data() : {
                    streakCount: 0, lastActiveDate: null,
                    lessonsCompleted: 0, signsLearned: 0
                };

                let newStreak = stats.streakCount || 0;
                const lastActive = stats.lastActiveDate;

                if (lastActive !== today) {
                    const yesterday = new Date();
                    yesterday.setDate(yesterday.getDate() - 1);
                    const yesterdayStr = yesterday.toISOString().split('T')[0];

                    if (lastActive === yesterdayStr) {
                        newStreak += 1;
                    } else {
                        newStreak = 1;
                    }
                }

                transaction.set(statsRef, {
                    streakCount: newStreak,
                    lastActiveDate: today,
                    lessonsCompleted: stats.lessonsCompleted || 0,
                    signsLearned: stats.signsLearned || 0
                });

                const progressRef = doc(db, 'users', uid, 'progress', lessonId);
                const progressDoc = await transaction.get(progressRef);
                const currentProgress = progressDoc.exists() ? progressDoc.data() : { completed: false, bestScore: 0 };

                if (score > currentProgress.bestScore) {
                    transaction.set(progressRef, { ...currentProgress, bestScore: score, updatedAt: new Date() }, { merge: true });
                }
            });

            await addDoc(collection(db, 'users', uid, 'attempts'), {
                lessonId, signId, score, createdAt: serverTimestamp()
            });

            const newAchievements = await this.checkAndAwardAchievements(uid);

            return { success: true, newAchievements };
        } catch (error) {
            return { success: false, error: error.message };
        }
    },

    async completeLesson(uid, lessonId, avgScore, signsCount = 0) {
        try {
            await runTransaction(db, async (transaction) => {
                const statsRef = doc(db, 'users', uid, 'stats', 'main');
                const statsDoc = await transaction.get(statsRef);
                const stats = statsDoc.exists() ? statsDoc.data() : {
                    lessonsCompleted: 0, signsLearned: 0
                };

                transaction.set(statsRef, {
                    ...stats,
                    lessonsCompleted: (stats.lessonsCompleted || 0) + 1,
                    signsLearned: (stats.signsLearned || 0) + signsCount
                }, { merge: true });

                const progressRef = doc(db, 'users', uid, 'progress', lessonId);
                transaction.set(progressRef, {
                    completed: true,
                    bestScore: avgScore,
                    completedAt: new Date(),
                    updatedAt: new Date()
                }, { merge: true });
            });

            const newAchievements = await this.checkAndAwardAchievements(uid);

            return { success: true, signsLearned: signsCount, newAchievements };
        } catch (error) {
            return { success: false, error: error.message };
        }
    },

    async getWeeklyProgress(uid) {
        try {
            const progressSnapshot = await getDocs(collection(db, 'users', uid, 'progress'));

            const today = new Date();
            const weekStart = this._getWeekStartDate(today);
            const weekEnd = new Date(weekStart);
            weekEnd.setDate(weekEnd.getDate() + 7);

            const days = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
            const weekData = { sun: 0, mon: 0, tue: 0, wed: 0, thu: 0, fri: 0, sat: 0 };

            progressSnapshot.docs.forEach(docSnap => {
                const data = docSnap.data();
                if (data.completed && data.completedAt) {
                    const completedDate = data.completedAt.toDate ?
                        data.completedAt.toDate() : new Date(data.completedAt);

                    if (completedDate >= weekStart && completedDate < weekEnd) {
                        const dayName = days[completedDate.getDay()];
                        weekData[dayName]++;
                    }
                }
            });

            return weekData;
        } catch (error) {
            return { sun: 0, mon: 0, tue: 0, wed: 0, thu: 0, fri: 0, sat: 0 };
        }
    },

    _getWeekStartDate(date) {
        const d = new Date(date);
        d.setDate(d.getDate() - d.getDay());
        d.setHours(0, 0, 0, 0);
        return d;
    },

    async getTotalProgress(uid) {
        try {
            const lessons = await this.getLessons();
            const totalLessons = lessons.length;

            if (totalLessons === 0) {
                return { completed: 0, total: 0, percentage: 0 };
            }

            const progress = await this.getUserProgress(uid);
            const completedLessons = Object.values(progress).filter(p => p.completed).length;
            const percentage = Math.round((completedLessons / totalLessons) * 100);

            return { completed: completedLessons, total: totalLessons, percentage };
        } catch (error) {
            return { completed: 0, total: 0, percentage: 0 };
        }
    },

    _achievements: [
        { id: 'first_sign', name: 'First Steps', description: 'Learn your first sign', icon: '👋', condition: (stats) => stats.signsLearned >= 1 },
        { id: 'ten_signs', name: 'Getting Started', description: 'Learn 10 signs', icon: '🌟', condition: (stats) => stats.signsLearned >= 10 },
        { id: 'fifty_signs', name: 'Sign Enthusiast', description: 'Learn 50 signs', icon: '🏆', condition: (stats) => stats.signsLearned >= 50 },
        { id: 'hundred_signs', name: 'Sign Master', description: 'Learn 100 signs', icon: '👑', condition: (stats) => stats.signsLearned >= 100 },
        { id: 'first_lesson', name: 'Lesson Complete', description: 'Complete your first lesson', icon: '📚', condition: (stats) => stats.lessonsCompleted >= 1 },
        { id: 'five_lessons', name: 'Dedicated Learner', description: 'Complete 5 lessons', icon: '📖', condition: (stats) => stats.lessonsCompleted >= 5 },
        { id: 'ten_lessons', name: 'Knowledge Seeker', description: 'Complete 10 lessons', icon: '🎓', condition: (stats) => stats.lessonsCompleted >= 10 },
        { id: 'streak_3', name: 'On Fire', description: 'Reach a 3-day streak', icon: '🔥', condition: (stats) => stats.streakCount >= 3 },
        { id: 'streak_7', name: 'Week Warrior', description: 'Reach a 7-day streak', icon: '⚡', condition: (stats) => stats.streakCount >= 7 },
        { id: 'streak_30', name: 'Monthly Master', description: 'Reach a 30-day streak', icon: '💎', condition: (stats) => stats.streakCount >= 30 }
    ],

    async getAchievements(uid) {
        try {
            const userDoc = await getDoc(doc(db, 'users', uid));
            const earnedIds = userDoc.exists() ? (userDoc.data().achievements || []) : [];

            return this._achievements.map(achievement => ({
                id: achievement.id,
                name: achievement.name,
                description: achievement.description,
                icon: achievement.icon,
                earned: earnedIds.includes(achievement.id)
            }));
        } catch (error) {
            return [];
        }
    },

    async checkAndAwardAchievements(uid) {
        try {
            const stats = await this.getUserStats(uid);
            if (!stats) return [];

            const userDoc = await getDoc(doc(db, 'users', uid));
            const earnedIds = userDoc.exists() ? (userDoc.data().achievements || []) : [];

            const newAchievements = [];
            for (const achievement of this._achievements) {
                if (!earnedIds.includes(achievement.id) && achievement.condition(stats)) {
                    newAchievements.push(achievement.id);
                }
            }

            if (newAchievements.length > 0) {
                await updateDoc(doc(db, 'users', uid), {
                    achievements: [...earnedIds, ...newAchievements]
                });
            }

            return newAchievements.map(id => {
                const a = this._achievements.find(x => x.id === id);
                return { id: a.id, name: a.name, description: a.description, icon: a.icon };
            });
        } catch (error) {
            return [];
        }
    },

    async resetUserProgress(uid) {
        try {
            const progressSnapshot = await getDocs(collection(db, 'users', uid, 'progress'));
            for (const docSnap of progressSnapshot.docs) {
                await deleteDoc(doc(db, 'users', uid, 'progress', docSnap.id));
            }

            const attemptsSnapshot = await getDocs(collection(db, 'users', uid, 'attempts'));
            for (const docSnap of attemptsSnapshot.docs) {
                await deleteDoc(doc(db, 'users', uid, 'attempts', docSnap.id));
            }

            await setDoc(doc(db, 'users', uid, 'stats', 'main'), {
                streakCount: 0,
                lastActiveDate: null,
                lessonsCompleted: 0,
                signsLearned: 0
            });

            await updateDoc(doc(db, 'users', uid), {
                achievements: []
            });

            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    },

    async getTodayLessonsCount(uid) {
        try {
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            const progressSnapshot = await getDocs(collection(db, 'users', uid, 'progress'));

            let count = 0;
            progressSnapshot.docs.forEach(docSnap => {
                const data = docSnap.data();
                if (data.completedAt) {
                    const completedDate = data.completedAt.toDate ?
                        data.completedAt.toDate() : new Date(data.completedAt);
                    if (completedDate >= today) {
                        count++;
                    }
                }
            });

            return count;
        } catch (error) {
            return 0;
        }
    }
};

export const Validator = {
    email(value) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value); },
    password(value) { return value.length >= 8; },
    username(value) { return /^[a-zA-Z0-9_]{3,20}$/.test(value); },
    required(value) { return value && value.trim().length > 0; },
    passwordStrength(value) {
        let strength = 0;
        if (value.length >= 8) strength++;
        if (/[A-Z]/.test(value)) strength++;
        if (/[0-9]/.test(value)) strength++;
        if (/[^A-Za-z0-9]/.test(value)) strength++;
        if (strength <= 1) return 'weak';
        if (strength <= 2) return 'medium';
        return 'strong';
    }
};

export const UI = {
    showError(element, message) {
        this.clearError(element);
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.textContent = message;
        errorDiv.style.cssText = 'color: var(--error-color); font-size: 0.875rem; margin-top: 0.25rem;';
        element.parentNode.appendChild(errorDiv);
        element.style.borderColor = 'var(--error-color)';
    },
    clearError(element) {
        const existing = element.parentNode.querySelector('.error-message');
        if (existing) existing.remove();
        element.style.borderColor = '';
    },
    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.textContent = message;
        const colors = { success: '#58cc02', error: '#ff4b4b', warning: '#ffc800', info: '#1cb0f6' };
        notification.style.cssText = `
            position: fixed; top: 20px; right: 20px; padding: 1rem 1.5rem;
            border-radius: 8px; color: white; font-weight: 600; z-index: 9999;
            background-color: ${colors[type] || colors.info};
            animation: slideIn 0.3s ease;
        `;
        document.body.appendChild(notification);
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }
};

export const Storage = {
    get(key) {
        try {
            const item = localStorage.getItem(key);
            return item ? JSON.parse(item) : null;
        } catch (e) {
            return null;
        }
    },
    set(key, value) {
        localStorage.setItem(key, JSON.stringify(value));
    },
    remove(key) {
        localStorage.removeItem(key);
    }
};

const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(style);
