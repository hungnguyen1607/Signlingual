
import { Auth, DB, UI, Storage } from './common.js';

let userProfile = null;
let userStats = null;
let currentUser = null;

document.addEventListener('DOMContentLoaded', async () => {
    const user = await Auth.waitForAuth();

    if (!user) {
        window.location.href = 'login.html';
        return;
    }

    currentUser = user;
    await loadSettings(user.uid);
    initSettingsHandlers();
    loadCameraDevices();
});

async function loadSettings(uid) {
    try {
        const [profile, stats] = await Promise.all([
            DB.getUserProfile(uid),
            DB.getUserStats(uid)
        ]);

        userProfile = profile;
        userStats = stats;

        updateStreakBadge();
        populateSettings();
    } catch (error) {
        console.error('Error loading settings:', error);
    }
}

function updateStreakBadge() {
    const streakCount = document.querySelector('.streak-count');
    if (streakCount && userStats) {
        streakCount.textContent = userStats.streakCount || 0;
    }
}

function populateSettings() {
    const emailValue = document.getElementById('user-email');
    if (emailValue) {
        emailValue.textContent = userProfile?.email || currentUser?.email || 'Not set';
    }

    const usernameValue = document.getElementById('user-username');
    if (usernameValue) {
        usernameValue.textContent = `@${userProfile?.username || 'user'}`;
    }

    const dailyGoal = userProfile?.dailyGoal || 1;
    const reminderTime = Storage.get('reminderTime') || '09:00';
    const sensitivity = Storage.get('sensitivity') || 5;
    const showOverlay = Storage.get('showOverlay') !== false;
    const pushNotifications = Storage.get('pushNotifications') !== false;
    const emailNotifications = Storage.get('emailNotifications') || false;
    const soundEffects = Storage.get('soundEffects') !== false;

    const goalSelect = document.getElementById('daily-goal');
    if (goalSelect) goalSelect.value = dailyGoal;

    const timeInput = document.getElementById('reminder-time');
    if (timeInput) timeInput.value = reminderTime;

    const sensitivityInput = document.getElementById('sensitivity');
    if (sensitivityInput) sensitivityInput.value = sensitivity;

    const overlayToggle = document.getElementById('show-overlay');
    if (overlayToggle) overlayToggle.checked = showOverlay;

    const pushToggle = document.getElementById('push-notifications');
    if (pushToggle) pushToggle.checked = pushNotifications;

    const emailToggle = document.getElementById('email-notifications');
    if (emailToggle) emailToggle.checked = emailNotifications;

    const soundToggle = document.getElementById('sound-effects');
    if (soundToggle) soundToggle.checked = soundEffects;
}

function initSettingsHandlers() {
    document.getElementById('daily-goal')?.addEventListener('change', async (e) => {
        const dailyGoal = parseInt(e.target.value);
        const result = await DB.updateUserSettings(currentUser.uid, { dailyGoal });
        if (result.success) {
            UI.showNotification('Daily goal updated', 'success');
        }
    });

    document.getElementById('reminder-time')?.addEventListener('change', (e) => {
        Storage.set('reminderTime', e.target.value);
        UI.showNotification('Reminder time updated', 'success');
    });

    document.getElementById('sensitivity')?.addEventListener('change', (e) => {
        Storage.set('sensitivity', parseInt(e.target.value));
    });

    document.getElementById('show-overlay')?.addEventListener('change', (e) => {
        Storage.set('showOverlay', e.target.checked);
    });

    document.getElementById('push-notifications')?.addEventListener('change', (e) => {
        Storage.set('pushNotifications', e.target.checked);
        if (e.target.checked) requestNotificationPermission();
    });

    document.getElementById('email-notifications')?.addEventListener('change', (e) => {
        Storage.set('emailNotifications', e.target.checked);
    });

    document.getElementById('sound-effects')?.addEventListener('change', (e) => {
        Storage.set('soundEffects', e.target.checked);
    });

    document.getElementById('reset-progress')?.addEventListener('click', async () => {
        if (confirm('Are you sure you want to reset all progress? This cannot be undone.')) {
            try {
                localStorage.removeItem('localProgress');
                localStorage.removeItem('lastActiveDate');
                localStorage.removeItem('justCompletedLesson');

                await DB.resetUserProgress(currentUser.uid);

                UI.showNotification('Progress reset successfully', 'success');
                setTimeout(() => window.location.reload(), 1000);
            } catch (error) {
                console.error('Error resetting progress:', error);
                UI.showNotification('Failed to reset progress', 'error');
            }
        }
    });

    document.getElementById('delete-account')?.addEventListener('click', async () => {
        if (confirm('Are you sure you want to delete your account? This cannot be undone.')) {
            const password = prompt('Please enter your password to confirm account deletion:');
            if (!password) {
                UI.showNotification('Password is required to delete account', 'error');
                return;
            }

            UI.showNotification('Deleting account...', 'info');

            try {
                console.log('Starting account deletion...');
                const result = await Auth.deleteAccount(password);
                console.log('Delete result:', result);

                if (result.success) {
                    localStorage.clear();
                    sessionStorage.clear();

                    UI.showNotification('Account deleted successfully', 'success');
                    setTimeout(() => {
                        window.location.replace('login.html');
                    }, 1000);
                } else {
                    console.error('Delete failed:', result.error);
                    let errorMsg = result.error || 'Failed to delete account';
                    if (errorMsg.includes('wrong-password') || errorMsg.includes('invalid-credential')) {
                        errorMsg = 'Incorrect password. Please try again.';
                    } else if (errorMsg.includes('requires-recent-login')) {
                        errorMsg = 'Please log out and log back in, then try again.';
                    }
                    UI.showNotification(errorMsg, 'error');
                }
            } catch (err) {
                console.error('Delete exception:', err);
                UI.showNotification('Error: ' + (err.message || 'An error occurred'), 'error');
            }
        }
    });

    document.getElementById('logout-btn')?.addEventListener('click', () => {
        Auth.logout();
    });

    const changePasswordBtn = document.querySelector('.setting-item:nth-child(2) .btn-text');
    if (changePasswordBtn) {
        changePasswordBtn.addEventListener('click', async () => {
            const currentPassword = prompt('Enter your current password:');
            if (!currentPassword) return;

            const newPassword = prompt('Enter your new password (min 8 characters):');
            if (!newPassword || newPassword.length < 8) {
                UI.showNotification('Password must be at least 8 characters', 'error');
                return;
            }

            const confirmPassword = prompt('Confirm your new password:');
            if (newPassword !== confirmPassword) {
                UI.showNotification('Passwords do not match', 'error');
                return;
            }

            const result = await Auth.changePassword(currentPassword, newPassword);
            if (result.success) {
                UI.showNotification('Password changed successfully', 'success');
            } else {
                UI.showNotification(result.error || 'Failed to change password', 'error');
            }
        });
    }
}

async function loadCameraDevices() {
    const select = document.getElementById('camera-select');
    if (!select) return;

    try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const cameras = devices.filter(d => d.kind === 'videoinput');

        if (cameras.length > 0) {
            select.innerHTML = cameras.map((cam, i) =>
                `<option value="${cam.deviceId}">${cam.label || `Camera ${i + 1}`}</option>`
            ).join('');
        }

        const savedCamera = Storage.get('selectedCamera');
        if (savedCamera) select.value = savedCamera;

        select.addEventListener('change', (e) => {
            Storage.set('selectedCamera', e.target.value);
            UI.showNotification('Camera updated', 'success');
        });
    } catch (e) {
        select.innerHTML = '<option>Camera access denied</option>';
    }
}

function requestNotificationPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }
}
