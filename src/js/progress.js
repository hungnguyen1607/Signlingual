
import { Auth, DB, UI } from './common.js';

let userStats = null;
let lessons = [];
let userProgress = {};
let weeklyData = null;
let totalData = null;

const localProgress = JSON.parse(localStorage.getItem('localProgress') || '{}');

document.addEventListener('DOMContentLoaded', async () => {
    const user = await Auth.waitForAuth();

    if (!user) {
        window.location.href = 'login.html';
        return;
    }

    await loadProgressData(user.uid);
});

async function loadProgressData(uid) {
    try {
        const [stats, lessonsData, progress, weekly, total] = await Promise.all([
            DB.getUserStats(uid),
            DB.getLessons(),
            DB.getUserProgress(uid),
            DB.getWeeklyProgress(uid),
            DB.getTotalProgress(uid)
        ]);

        userStats = stats;
        lessons = lessonsData;
        userProgress = progress;
        weeklyData = weekly;
        totalData = total;

        mergeLocalProgress();

        loadWeeklyChart();
        loadTotalProgress();
        renderLessonsProgress();
    } catch (error) {
        console.error('Error loading progress:', error);
        UI.showNotification('Error loading progress', 'error');
        mergeLocalProgress();
        loadWeeklyChart();
        loadTotalProgress();
        renderLessonsProgress();
    }
}

function mergeLocalProgress() {
    for (const [lessonId, data] of Object.entries(localProgress)) {
        if (lessonId.startsWith('chest')) continue;
        if (!userProgress[lessonId] || !userProgress[lessonId].completed) {
            if (data.completed) {
                userProgress[lessonId] = data;
            }
        }
    }
}

function loadWeeklyChart() {
    const dayBars = document.querySelectorAll('.day-bar');

    const days = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
    const weekArray = days.map(day => weeklyData?.[day] || 0);

    const today = new Date();
    const todayIndex = (today.getDay() + 6) % 7;

    for (const [lessonId, data] of Object.entries(localProgress)) {
        if (lessonId.startsWith('chest')) continue;
        if (data.completed && data.completedAt) {
            const completedDate = new Date(data.completedAt);
            const daysDiff = Math.floor((today - completedDate) / (1000 * 60 * 60 * 24));
            if (daysDiff < 7) {
                const completedDayIndex = (completedDate.getDay() + 6) % 7;
                weekArray[completedDayIndex]++;
            }
        }
    }

    const weekMinutes = weekArray.map(lessons => lessons * 10);
    const maxMinutes = Math.max(...weekMinutes, 30);

    dayBars.forEach((bar, i) => {
        const minutes = weekMinutes[i];
        const height = (minutes / maxMinutes) * 100;
        bar.style.setProperty('--height', `${Math.max(height, minutes > 0 ? 15 : 5)}%`);

        let label = bar.querySelector('.minutes-label');
        if (!label) {
            label = document.createElement('span');
            label.className = 'minutes-label';
            bar.appendChild(label);
        }
        label.textContent = minutes > 0 ? `${minutes}m` : '';

        if (i === todayIndex) {
            bar.classList.add('today');
        } else {
            bar.classList.remove('today');
        }
    });
}


function loadTotalProgress() {
    const totalLessons = lessons.length || 4;

    let completedCount = 0;

    if (totalData && totalData.completed) {
        completedCount = totalData.completed;
    }

    for (const [lessonId, data] of Object.entries(localProgress)) {
        if (lessonId.startsWith('chest')) continue;
        if (data.completed && !userProgress[lessonId]?.completed) {
            completedCount++;
        }
    }

    const firebaseCompleted = Object.values(userProgress).filter(p => p.completed).length;
    completedCount = Math.max(completedCount, firebaseCompleted);

    const percentage = Math.round((completedCount / totalLessons) * 100);

    const percentText = document.querySelector('.progress-percent');
    if (percentText) percentText.textContent = `${percentage}%`;

    const progressFill = document.querySelector('.circular-progress .progress-fill');
    if (progressFill) {
        const circumference = 2 * Math.PI * 45;
        const offset = circumference - (percentage / 100) * circumference;
        progressFill.style.strokeDasharray = circumference;
        progressFill.style.strokeDashoffset = offset;
    }
}

function renderLessonsProgress() {
    const container = document.getElementById('lessons-list');
    if (!container) return;

    container.innerHTML = '';

    const staticLessons = [
        { id: '1', title: 'Alphabet A-M' },
        { id: '2', title: 'Alphabet N-Z' },
        { id: '3', title: 'Conuhack' },
        { id: '4', title: 'Number 1-9' }
    ];

    const lessonsToShow = lessons.length > 0 ? lessons.slice(0, 4) : staticLessons;

    let prevUnlocked = true;

    lessonsToShow.forEach((lesson, index) => {
        const lessonId = String(lesson.id || (index + 1));

        const firebaseProgress = userProgress[lessonId];
        const localProg = localProgress[lessonId];

        const isCompleted = !!(firebaseProgress?.completed || localProg?.completed);
        const bestScore = firebaseProgress?.bestScore || localProg?.bestScore || 0;
        const isCurrent = !isCompleted && prevUnlocked;

        let iconClass = 'locked';
        let icon = '🔒';
        let itemClass = '';

        if (isCompleted) {
            iconClass = 'completed';
            icon = '✓';
            itemClass = 'completed';
        } else if (isCurrent) {
            iconClass = 'current';
            icon = '★';
            itemClass = '';
        } else {
            itemClass = 'locked';
        }

        const percent = isCompleted ? 100 : bestScore;

        const item = document.createElement('div');
        item.className = `lesson-progress-item ${itemClass}`;
        item.dataset.lesson = lessonId;

        item.innerHTML = `
            <div class="lesson-icon ${iconClass}">${icon}</div>
            <div class="lesson-details">
                <span class="lesson-name">${lesson.title}</span>
                <div class="lesson-bar">
                    <div class="lesson-bar-fill" style="width: ${percent}%"></div>
                </div>
            </div>
            <span class="lesson-percent">${percent}%</span>
        `;

        container.appendChild(item);
        prevUnlocked = isCompleted;
    });
}
