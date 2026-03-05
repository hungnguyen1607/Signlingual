// signlingo api client - talks to the backend

const API_URL = 'http://localhost:3001/api';
let accessToken = null;

// store token in memory and localstorage for persistence
function setAccessToken(token) {
    accessToken = token;
    if (token) {
        localStorage.setItem('accessToken', token);
    } else {
        localStorage.removeItem('accessToken');
    }
}

function getAccessToken() {
    if (!accessToken) {
        accessToken = localStorage.getItem('accessToken');
    }
    return accessToken;
}

// core fetch function with auth and error handling
async function fetchAPI(endpoint, options = {}) {
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };

    const token = getAccessToken();
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    // add timeout using abortcontroller (30 seconds default)
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), options.timeout || 30000);

    try {
        const res = await fetch(`${API_URL}${endpoint}`, {
            ...options,
            headers,
            credentials: 'include', // include cookies for refresh token
            signal: controller.signal
        });

        clearTimeout(timeout);

        // handle 401 - try to refresh token (but not for auth endpoints)
        const isAuthEndpoint = endpoint.startsWith('/auth/');
        if (res.status === 401 && !options._retried && !isAuthEndpoint) {
            const refreshed = await refreshToken();
            if (refreshed) {
                // retry the request with new token
                return fetchAPI(endpoint, { ...options, _retried: true });
            }
            // refresh failed, redirect to login
            window.location.href = 'login.html';
            return null;
        }

        return res;
    } catch (error) {
        clearTimeout(timeout);
        if (error.name === 'AbortError') {
            console.error('API request timed out:', endpoint);
            throw new Error('Request timed out. Please check your connection and try again.');
        }
        console.error('API request failed:', error);
        throw error;
    }
}

// refresh the access token using the refresh token cookie
async function refreshToken() {
    try {
        const res = await fetch(`${API_URL}/auth/refresh`, {
            method: 'POST',
            credentials: 'include'
        });

        if (res.ok) {
            const data = await res.json();
            setAccessToken(data.accessToken);
            return true;
        }
        return false;
    } catch (error) {
        console.error('Token refresh failed:', error);
        return false;
    }
}

// clear auth state
function clearAuth() {
    accessToken = null;
    localStorage.removeItem('accessToken');
    localStorage.removeItem('currentUser');
}

// get stored user info
function getStoredUser() {
    const user = localStorage.getItem('currentUser');
    return user ? JSON.parse(user) : null;
}

// store user info
function storeUser(user) {
    localStorage.setItem('currentUser', JSON.stringify(user));
}

// export the api client
export const api = {
    // auth methods
    async register(email, password, username) {
        const res = await fetchAPI('/auth/register', {
            method: 'POST',
            body: JSON.stringify({ email, password, username })
        });

        if (!res) return { success: false, error: 'Request failed' };

        const data = await res.json();

        if (res.ok) {
            setAccessToken(data.accessToken);
            storeUser(data.user);
            return { success: true, user: data.user };
        }

        return { success: false, error: data.error };
    },

    async login(email, password) {
        const res = await fetchAPI('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });

        if (!res) return { success: false, error: 'Request failed' };

        const data = await res.json();

        if (res.ok) {
            setAccessToken(data.accessToken);
            storeUser(data.user);
            return { success: true, user: data.user };
        }

        return { success: false, error: data.error };
    },

    async logout() {
        await fetchAPI('/auth/logout', { method: 'POST' });
        clearAuth();
        window.location.href = 'login.html';
        return { success: true };
    },

    async changePassword(currentPassword, newPassword) {
        const res = await fetchAPI('/auth/password', {
            method: 'PUT',
            body: JSON.stringify({ currentPassword, newPassword })
        });

        if (!res) return { success: false, error: 'Request failed' };

        const data = await res.json();
        return res.ok ? { success: true } : { success: false, error: data.error };
    },

    async deleteAccount(password) {
        const res = await fetchAPI('/auth/account', {
            method: 'DELETE',
            body: JSON.stringify({ password })
        });

        if (!res) return { success: false, error: 'Request failed' };

        const data = await res.json();

        if (res.ok) {
            clearAuth();
            return { success: true };
        }

        return { success: false, error: data.error };
    },

    async getCurrentUser() {
        const res = await fetchAPI('/auth/me');
        if (!res || !res.ok) return null;
        return await res.json();
    },

    // check if user is authenticated
    isLoggedIn() {
        return !!getAccessToken();
    },

    getUser() {
        return getStoredUser();
    },

    // wait for auth to be ready (check stored token or try refresh)
    async waitForAuth() {
        // check if we have a stored token
        if (getAccessToken()) {
            const user = await this.getCurrentUser();
            if (user) {
                storeUser(user);
                return user;
            }
        }

        // try to refresh token
        const refreshed = await refreshToken();
        if (refreshed) {
            const user = await this.getCurrentUser();
            if (user) {
                storeUser(user);
                return user;
            }
        }

        return null;
    },

    // user methods
    async getUserProfile(uid) {
        const res = await fetchAPI(`/users/${uid}/profile`);
        if (!res || !res.ok) return null;
        return await res.json();
    },

    async getUserStats(uid) {
        const res = await fetchAPI(`/users/${uid}/stats`);
        if (!res || !res.ok) return null;
        return await res.json();
    },

    async updateUserSettings(uid, settings) {
        const res = await fetchAPI(`/users/${uid}/settings`, {
            method: 'PUT',
            body: JSON.stringify(settings)
        });

        if (!res) return { success: false, error: 'Request failed' };

        const data = await res.json();
        return res.ok ? { success: true } : { success: false, error: data.error };
    },

    // lesson methods
    async getLessons() {
        const res = await fetchAPI('/lessons');
        if (!res || !res.ok) return [];
        return await res.json();
    },

    async getLessonWithSigns(lessonId) {
        const res = await fetchAPI(`/lessons/${lessonId}`);
        if (!res || !res.ok) return null;
        return await res.json();
    },

    // progress methods
    async getUserProgress(uid) {
        const res = await fetchAPI('/progress');
        if (!res || !res.ok) return {};
        return await res.json();
    },

    async recordAttempt(uid, lessonId, signId, score) {
        const res = await fetchAPI('/progress/attempt', {
            method: 'POST',
            body: JSON.stringify({ lessonId, signId, score })
        });

        if (!res) return { success: false, error: 'Request failed' };

        const data = await res.json();
        return res.ok ? { success: true, newAchievements: data.newAchievements || [] } : { success: false, error: data.error };
    },

    async completeLesson(uid, lessonId, avgScore, signsCount = 0) {
        const res = await fetchAPI('/progress/complete', {
            method: 'POST',
            body: JSON.stringify({ lessonId, avgScore, signsCount })
        });

        if (!res) return { success: false, error: 'Request failed' };

        const data = await res.json();
        return res.ok ? {
            success: true,
            signsLearned: data.signsLearned,
            xpGain: data.xpGain,
            newAchievements: data.newAchievements || []
        } : { success: false, error: data.error };
    },

    async getWeeklyProgress(uid) {
        const res = await fetchAPI('/progress/weekly');
        if (!res || !res.ok) return { sun: 0, mon: 0, tue: 0, wed: 0, thu: 0, fri: 0, sat: 0 };
        return await res.json();
    },

    async getTodayLessonsCount(uid) {
        const res = await fetchAPI('/progress/today');
        if (!res || !res.ok) return 0;
        const data = await res.json();
        return data.count || 0;
    },

    async getAchievements(uid) {
        const res = await fetchAPI('/progress/achievements');
        if (!res || !res.ok) return [];
        return await res.json();
    },

    async resetUserProgress(uid) {
        const res = await fetchAPI('/progress/reset', { method: 'POST' });

        if (!res) return { success: false, error: 'Request failed' };

        const data = await res.json();
        return res.ok ? { success: true } : { success: false, error: data.error };
    },

    async getTotalProgress(uid) {
        const [lessons, progress] = await Promise.all([
            this.getLessons(),
            this.getUserProgress(uid)
        ]);

        const totalLessons = lessons.length;
        if (totalLessons === 0) {
            return { completed: 0, total: 0, percentage: 0 };
        }

        const completedLessons = Object.values(progress).filter(p => p.completed).length;
        const percentage = Math.round((completedLessons / totalLessons) * 100);

        return { completed: completedLessons, total: totalLessons, percentage };
    }
};

export default api;
