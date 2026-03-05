// common utilities - wraps the api client for backwards compat
import { api } from './api.js';

export const Auth = {
    getUser() {
        return api.getUser();
    },

    isLoggedIn() {
        return api.isLoggedIn();
    },

    async register(email, password, username) {
        return await api.register(email, password, username);
    },

    async login(email, password) {
        return await api.login(email, password);
    },

    async logout() {
        return await api.logout();
    },

    waitForAuth() {
        return api.waitForAuth();
    },

    async changePassword(currentPassword, newPassword) {
        return await api.changePassword(currentPassword, newPassword);
    },

    async deleteAccount(password) {
        return await api.deleteAccount(password);
    }
};

export const DB = {
    async getUserProfile(uid) {
        return await api.getUserProfile(uid);
    },

    async getUserStats(uid) {
        return await api.getUserStats(uid);
    },

    async updateUserSettings(uid, settings) {
        return await api.updateUserSettings(uid, settings);
    },

    async getLessons() {
        return await api.getLessons();
    },

    async getLessonWithSigns(lessonId) {
        return await api.getLessonWithSigns(lessonId);
    },

    async getUserProgress(uid) {
        return await api.getUserProgress(uid);
    },

    async recordAttempt(uid, lessonId, signId, score) {
        return await api.recordAttempt(uid, lessonId, signId, score);
    },

    async completeLesson(uid, lessonId, avgScore, signsCount = 0) {
        return await api.completeLesson(uid, lessonId, avgScore, signsCount);
    },

    async getWeeklyProgress(uid) {
        return await api.getWeeklyProgress(uid);
    },

    async getTotalProgress(uid) {
        return await api.getTotalProgress(uid);
    },

    async getAchievements(uid) {
        return await api.getAchievements(uid);
    },

    async resetUserProgress(uid) {
        return await api.resetUserProgress(uid);
    },

    async getTodayLessonsCount(uid) {
        return await api.getTodayLessonsCount(uid);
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
