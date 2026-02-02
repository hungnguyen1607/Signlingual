/**
 * Dashboard Page JavaScript
 */

import { Auth, DB, UI } from './common.js';

let userProfile = null;
let userStats = null;
let lessons = [];
let userProgress = {};

// Track local progress for static lessons
const localProgress = JSON.parse(localStorage.getItem('localProgress') || '{}');

document.addEventListener('DOMContentLoaded', async () => {
    // Wait for Firebase auth to initialize
    const user = await Auth.waitForAuth();

    if (!user) {
        window.location.href = 'login.html';
        return;
    }

    await loadDashboardData(user.uid);

    // Check if we just completed a lesson
    checkForCompletionAnimation();
});

async function loadDashboardData(uid) {
    try {
        // Load all data in parallel
        const [profile, stats, lessonsData, progress, todayCount] = await Promise.all([
            DB.getUserProfile(uid),
            DB.getUserStats(uid),
            DB.getLessons(),
            DB.getUserProgress(uid),
            DB.getTodayLessonsCount(uid)
        ]);

        userProfile = profile;
        userStats = stats;
        lessons = lessonsData;
        userProgress = progress;

        updateWelcomeSection();
        updateStreakBadge();
        updateDailyProgress(todayCount);
        renderLearningPath();
    } catch (error) {
        console.error('Error loading dashboard:', error);
        UI.showNotification('Error loading dashboard', 'error');
    }
}

function updateWelcomeSection() {
    const usernameSpan = document.getElementById('username');
    if (usernameSpan && userProfile) {
        usernameSpan.textContent = userProfile.username || userProfile.email?.split('@')[0] || 'Learner';
    }
}

function updateStreakBadge() {
    const streakCount = document.querySelector('.streak-count');
    if (streakCount && userStats) {
        streakCount.textContent = userStats.streakCount || 0;
    }
}

function updateDailyProgress(todayCount = 0) {
    const dailyGoal = userProfile?.dailyGoal || 1;

    // Also count from localStorage (since Firestore may not be available)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let localTodayCount = 0;

    for (const [lessonId, data] of Object.entries(localProgress)) {
        if (lessonId.startsWith('chest')) continue;
        if (data.completed && data.completedAt) {
            const completedDate = new Date(data.completedAt);
            if (completedDate >= today) {
                localTodayCount++;
            }
        }
    }

    // Use the higher of Firebase count or local count
    const todayLessons = Math.min(Math.max(todayCount, localTodayCount), dailyGoal);

    const progressCircle = document.getElementById('daily-progress');
    const progressText = progressCircle?.querySelector('.progress-text');

    if (progressText) {
        progressText.textContent = `${todayLessons}/${dailyGoal}`;
    }

    if (progressCircle) {
        const percentage = Math.min((todayLessons / dailyGoal) * 100, 100);
        const degrees = (percentage / 100) * 360;
        progressCircle.style.background = `conic-gradient(
            var(--primary-color) 0deg ${degrees}deg,
            var(--border-color) ${degrees}deg 360deg
        )`;
    }

    const goalMessage = document.querySelector('.daily-goal p:last-child');
    if (goalMessage) {
        const remaining = Math.max(dailyGoal - todayLessons, 0);
        goalMessage.textContent = remaining === 0
            ? "You've reached your daily goal!"
            : `Complete ${remaining} more lesson${remaining > 1 ? 's' : ''} to reach your goal!`;
    }
}

function renderLearningPath() {
    const container = document.getElementById('learning-path');
    if (!container) return;

    // If no lessons from DB, use static HTML with local progress
    if (!lessons || lessons.length === 0) {
        updateStaticLearningPath();
        addPathClickHandlers();
        return;
    }

    container.innerHTML = '';

    // Path order: Lesson 1, Chest, Lesson 2
    const pathOrder = [
        { type: 'lesson', index: 0 },  // Alphabet A-C
        { type: 'chest' },              // Reward Chest
        { type: 'lesson', index: 1 }   // CONUHACK
    ];

    let prevUnlocked = true;

    pathOrder.forEach((item) => {
        if (item.type === 'lesson') {
            const lesson = lessons[item.index];
            if (!lesson) return;

            const progress = userProgress[lesson.id];
            const isCompleted = !!progress?.completed;
            const isCurrent = !isCompleted && prevUnlocked;

            let status = 'locked';
            let icon = '🔒';

            if (isCompleted) {
                status = 'completed';
                icon = '✓';
            } else if (isCurrent) {
                status = 'current';
                icon = '★';
            }

            const node = document.createElement('div');
            node.className = `path-node ${status}`;
            node.dataset.lessonId = lesson.id;

            node.innerHTML = `
                <div class="node-connector"></div>
                <div class="node-circle">
                    <span class="node-icon">${icon}</span>
                </div>
                <div class="node-info">
                    <span class="node-title">${lesson.title}</span>
                    ${isCurrent ? `<a href="lesson.html?id=${lesson.id}" class="start-btn">START</a>` : ''}
                </div>
            `;

            container.appendChild(node);
            prevUnlocked = isCompleted;

        } else if (item.type === 'chest') {
            const chestUnlocked = prevUnlocked;
            const chestNode = document.createElement('div');
            chestNode.className = `path-node chest ${chestUnlocked ? '' : 'locked'}`;

            chestNode.innerHTML = `
                <div class="node-connector"></div>
                <div class="node-circle">
                    <span class="node-icon">🎁</span>
                </div>
                <div class="node-info">
                    <span class="node-title">Reward Chest</span>
                </div>
            `;

            container.appendChild(chestNode);
        }
    });

    addPathClickHandlers();
}

function updateStaticLearningPath() {
    const lesson1Node = document.querySelector('.path-node[data-lesson="1"]');
    const chestNode = document.querySelector('.path-node.chest');
    const lesson2Node = document.querySelector('.path-node[data-lesson="2"]');

    const lesson1Completed = localProgress['1']?.completed;
    const chestClaimed = localProgress['chest1']?.claimed;
    const lesson2Completed = localProgress['2']?.completed;

    // Update Lesson 1
    if (lesson1Node) {
        if (lesson1Completed) {
            lesson1Node.className = 'path-node completed';
            lesson1Node.dataset.lessonId = '1';
            lesson1Node.querySelector('.node-icon').textContent = '✓';
            const startBtn = lesson1Node.querySelector('.start-btn');
            if (startBtn) startBtn.remove();
        } else {
            lesson1Node.className = 'path-node current';
            lesson1Node.dataset.lessonId = '1';
        }
    }

    // Update Chest
    if (chestNode) {
        if (lesson1Completed && !chestClaimed) {
            chestNode.classList.remove('locked');
            chestNode.classList.add('unlocked', 'pulse-glow');
        } else if (chestClaimed) {
            chestNode.classList.remove('locked', 'pulse-glow');
            chestNode.classList.add('claimed');
            chestNode.querySelector('.node-icon').textContent = '✅';
        }
    }

    // Update Lesson 2
    if (lesson2Node) {
        if (lesson2Completed) {
            lesson2Node.className = 'path-node completed';
            lesson2Node.dataset.lessonId = '2';
            lesson2Node.querySelector('.node-icon').textContent = '✓';
        } else if (chestClaimed) {
            lesson2Node.className = 'path-node current';
            lesson2Node.dataset.lessonId = '2';
            lesson2Node.querySelector('.node-icon').textContent = '★';
            // Add start button if not present
            const nodeInfo = lesson2Node.querySelector('.node-info');
            if (nodeInfo && !nodeInfo.querySelector('.start-btn')) {
                const startBtn = document.createElement('a');
                startBtn.href = 'lesson.html?id=2';
                startBtn.className = 'start-btn';
                startBtn.textContent = 'START';
                nodeInfo.appendChild(startBtn);
            }
        }
    }
}

function checkForCompletionAnimation() {
    const justCompleted = localStorage.getItem('justCompletedLesson');
    if (!justCompleted) return;

    // Clear the flag
    localStorage.removeItem('justCompletedLesson');

    // Mark lesson as completed in local progress
    localProgress[justCompleted] = { completed: true, completedAt: new Date().toISOString() };
    localStorage.setItem('localProgress', JSON.stringify(localProgress));

    // Find the lesson node and animate it
    const lessonNode = document.querySelector(`.path-node[data-lesson="${justCompleted}"]`);
    if (lessonNode) {
        // Add completion animation
        lessonNode.classList.add('just-completed');
        lessonNode.querySelector('.node-icon').textContent = '✓';

        // Remove start button
        const startBtn = lessonNode.querySelector('.start-btn');
        if (startBtn) startBtn.remove();

        // After animation, update to completed state and highlight chest
        setTimeout(() => {
            lessonNode.classList.remove('current', 'just-completed');
            lessonNode.classList.add('completed');

            // Highlight the chest
            const chestNode = document.querySelector('.path-node.chest');
            if (chestNode && justCompleted === '1') {
                chestNode.classList.remove('locked');
                chestNode.classList.add('unlocked', 'pulse-glow');
                UI.showNotification('Reward chest unlocked! Click to claim!', 'success');
            }
        }, 1500);
    }
}

function addPathClickHandlers() {
    document.querySelectorAll('.path-node.completed, .path-node.current').forEach(node => {
        node.addEventListener('click', (e) => {
            if (e.target.classList.contains('start-btn')) return;
            const lessonId = node.dataset.lessonId || node.dataset.lesson;
            if (lessonId) {
                window.location.href = `lesson.html?id=${lessonId}`;
            }
        });
    });

    document.querySelectorAll('.path-node.chest').forEach(node => {
        node.addEventListener('click', () => {
            if (node.classList.contains('locked')) {
                UI.showNotification('Complete more lessons to unlock!', 'info');
            } else if (node.classList.contains('claimed')) {
                UI.showNotification('Already claimed!', 'info');
            } else {
                // Claim the chest!
                claimChest(node);
            }
        });
    });
}

function claimChest(chestNode) {
    // Animate chest opening
    chestNode.classList.add('opening');
    chestNode.querySelector('.node-icon').textContent = '🎉';

    setTimeout(() => {
        // Mark chest as claimed
        localProgress['chest1'] = { claimed: true, claimedAt: new Date().toISOString() };
        localStorage.setItem('localProgress', JSON.stringify(localProgress));

        chestNode.classList.remove('opening', 'pulse-glow', 'unlocked');
        chestNode.classList.add('claimed');
        chestNode.querySelector('.node-icon').textContent = '✅';

        UI.showNotification('Chest opened! +50 XP', 'success');

        // Unlock lesson 2
        setTimeout(() => {
            unlockNextLesson();
        }, 500);
    }, 1000);
}

function unlockNextLesson() {
    const lesson2Node = document.querySelector('.path-node[data-lesson="2"]');
    if (lesson2Node && lesson2Node.classList.contains('locked')) {
        lesson2Node.classList.remove('locked');
        lesson2Node.classList.add('current', 'just-unlocked');
        lesson2Node.querySelector('.node-icon').textContent = '★';

        // Add start button
        const nodeInfo = lesson2Node.querySelector('.node-info');
        if (nodeInfo && !nodeInfo.querySelector('.start-btn')) {
            const startBtn = document.createElement('a');
            startBtn.href = 'lesson.html?id=2';
            startBtn.className = 'start-btn';
            startBtn.textContent = 'START';
            nodeInfo.appendChild(startBtn);
        }

        UI.showNotification('New lesson unlocked!', 'success');

        // Re-add click handlers for the new current node
        lesson2Node.addEventListener('click', (e) => {
            if (e.target.classList.contains('start-btn')) return;
            window.location.href = 'lesson.html?id=2';
        });
    }
}
