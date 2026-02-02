
import { Auth, DB, UI, Storage } from './common.js';

let userProfile = null;
let userStats = null;
let userAchievements = [];
let currentAuthUser = null;

const localProgress = JSON.parse(localStorage.getItem('localProgress') || '{}');

document.addEventListener('DOMContentLoaded', async () => {
    const user = await Auth.waitForAuth();

    if (!user) {
        window.location.href = 'login.html';
        return;
    }

    currentAuthUser = user;
    await loadProfileData(user.uid);
    initAvatarUpload();
});

async function loadProfileData(uid) {
    try {
        const [profile, stats, achievements, progress] = await Promise.all([
            DB.getUserProfile(uid),
            DB.getUserStats(uid),
            DB.getAchievements(uid),
            DB.getUserProgress(uid)
        ]);

        userProfile = profile;
        userStats = stats || { streakCount: 0, signsLearned: 0, lessonsCompleted: 0 };
        userAchievements = achievements;

        mergeLocalProgress(progress);

        updateProfileHeader();
        updateStats();
        updateAchievements();
    } catch (error) {
        console.error('Error loading profile:', error);
        mergeLocalProgress({});
        updateProfileHeader();
        updateStats();
        updateAchievements();
    }
}

function mergeLocalProgress(firebaseProgress) {
    let localLessonsCompleted = 0;
    let localSignsLearned = 0;

    for (const [lessonId, data] of Object.entries(localProgress)) {
        if (lessonId.startsWith('chest')) continue;
        if (data.completed && !firebaseProgress[lessonId]?.completed) {
            localLessonsCompleted++;
            localSignsLearned += 13;
        }
    }

    if (!userStats) {
        userStats = { streakCount: 0, signsLearned: 0, lessonsCompleted: 0 };
    }

    userStats.lessonsCompleted = Math.max(userStats.lessonsCompleted || 0, localLessonsCompleted);
    userStats.signsLearned = Math.max(userStats.signsLearned || 0, localSignsLearned);

    const lastActive = localStorage.getItem('lastActiveDate');
    const today = new Date().toISOString().split('T')[0];

    if (lastActive === today && !userStats.streakCount) {
        userStats.streakCount = 1;
    }
}

function updateProfileHeader() {
    const displayName = userProfile?.displayName || userProfile?.fullName || userProfile?.name || currentAuthUser?.displayName || userProfile?.username || 'Learner';
    const email = userProfile?.email || currentAuthUser?.email || '';
    const username = userProfile?.username || email.split('@')[0] || 'learner';

    console.log('Profile data:', userProfile);

    const profileName = document.getElementById('profile-name');
    if (profileName) {
        profileName.textContent = displayName;
    }

    const avatar = document.getElementById('user-avatar');
    if (avatar) {
        const nameParts = displayName.split(' ');
        const initials = nameParts.length > 1
            ? (nameParts[0][0] + nameParts[nameParts.length - 1][0]).toUpperCase()
            : displayName.substring(0, 2).toUpperCase();
        const span = avatar.querySelector('span');
        if (span) span.textContent = initials;
    }

    const usernameEl = document.getElementById('profile-username');
    if (usernameEl) {
        usernameEl.textContent = `@${username.toLowerCase()}`;
    }

    const emailEl = document.getElementById('profile-email');
    if (emailEl) {
        emailEl.textContent = email;
    }

    const memberSince = document.getElementById('member-since');
    if (memberSince && userProfile?.createdAt) {
        let date;
        if (userProfile.createdAt.toDate) {
            date = userProfile.createdAt.toDate();
        } else if (userProfile.createdAt.seconds) {
            date = new Date(userProfile.createdAt.seconds * 1000);
        } else {
            date = new Date(userProfile.createdAt);
        }
        const options = { year: 'numeric', month: 'long' };
        memberSince.textContent = `Member since ${date.toLocaleDateString('en-US', options)}`;
    } else if (memberSince && currentAuthUser?.metadata?.creationTime) {
        const date = new Date(currentAuthUser.metadata.creationTime);
        const options = { year: 'numeric', month: 'long' };
        memberSince.textContent = `Member since ${date.toLocaleDateString('en-US', options)}`;
    }
}

function updateStats() {
    const statCards = document.querySelectorAll('.stat-card .stat-value');

    if (statCards.length >= 3 && userStats) {
        statCards[0].textContent = userStats.streakCount || 0;
        statCards[1].textContent = userStats.signsLearned || 0;
        statCards[2].textContent = userStats.lessonsCompleted || 0;
    }
}

function updateAchievements() {
    const achievementsGrid = document.querySelector('.achievements-grid');
    if (!achievementsGrid) return;

    const achievementDefs = [
        {
            id: 'first_sign',
            name: 'First Sign',
            icon: '👋',
            description: 'Learn your first sign',
            condition: () => (userStats?.signsLearned || 0) >= 1
        },
        {
            id: 'week_streak',
            name: 'Week Streak',
            icon: '🔥',
            description: 'Maintain a 7-day streak',
            condition: () => (userStats?.streakCount || 0) >= 7
        },
        {
            id: 'alphabet_master',
            name: 'Alphabet Master',
            icon: '🔤',
            description: 'Complete all alphabet lessons',
            condition: () => (userStats?.lessonsCompleted || 0) >= 2
        },
        {
            id: 'thirty_day_streak',
            name: '30 Day Streak',
            icon: '🏆',
            description: 'Maintain a 30-day streak',
            condition: () => (userStats?.streakCount || 0) >= 30
        },
        {
            id: 'ten_signs',
            name: 'Getting Started',
            icon: '🌟',
            description: 'Learn 10 signs',
            condition: () => (userStats?.signsLearned || 0) >= 10
        },
        {
            id: 'course_complete',
            name: 'Course Complete',
            icon: '🎓',
            description: 'Complete all available lessons',
            condition: () => (userStats?.lessonsCompleted || 0) >= 2
        }
    ];

    achievementsGrid.innerHTML = '';

    achievementDefs.forEach(achievement => {
        const isUnlocked = achievement.condition();

        const firebaseEarned = userAchievements?.find(a => a.id === achievement.id && a.earned);

        const div = document.createElement('div');
        div.className = `achievement ${isUnlocked || firebaseEarned ? 'unlocked' : 'locked'}`;
        div.dataset.achievement = achievement.id;
        div.title = achievement.description;

        div.innerHTML = `
            <span class="achievement-icon">${achievement.icon}</span>
            <span class="achievement-name">${achievement.name}</span>
        `;

        achievementsGrid.appendChild(div);
    });
}


function initAvatarUpload() {
    const avatarBtn = document.querySelector('.avatar-edit-btn');
    if (!avatarBtn) return;

    avatarBtn.addEventListener('click', () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';

        input.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;

            if (file.size > 5 * 1024 * 1024) {
                UI.showNotification('Image must be less than 5MB', 'error');
                return;
            }

            const reader = new FileReader();
            reader.onload = (e) => {
                const avatar = document.getElementById('user-avatar');
                avatar.innerHTML = `<img src="${e.target.result}" alt="Avatar" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`;
                Storage.set('avatarUrl', e.target.result);
                UI.showNotification('Avatar updated!', 'success');
            };
            reader.readAsDataURL(file);
        });

        input.click();
    });

    const savedAvatar = Storage.get('avatarUrl');
    if (savedAvatar) {
        const avatar = document.getElementById('user-avatar');
        if (avatar) {
            avatar.innerHTML = `<img src="${savedAvatar}" alt="Avatar" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`;
        }
    }
}
