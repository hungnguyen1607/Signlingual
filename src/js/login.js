
import { Auth, Validator, UI } from './common.js';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

document.addEventListener('DOMContentLoaded', async () => {
    const form = document.getElementById('login-form');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const googleBtn = document.getElementById('google-login');

    // check for oauth callback token in url FIRST
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    const error = urlParams.get('error');

    if (error) {
        const errorMessages = {
            'oauth_denied': 'Google login was cancelled',
            'oauth_failed': 'Google login failed. Please try again.',
            'no_email': 'Could not get email from Google',
            'invalid_state': 'Invalid login state. Please try again.',
        };
        UI.showNotification(errorMessages[error] || 'Login failed', 'error');
        window.history.replaceState({}, '', window.location.pathname);
    }

    if (token) {
        // store token and redirect
        localStorage.setItem('accessToken', token);
        window.location.href = 'dashboard.html';
        return;
    }

    // attach event listeners IMMEDIATELY before any async calls
    // this prevents form submission if user clicks before waitForAuth completes
    if (googleBtn) {
        googleBtn.addEventListener('click', () => {
            window.location.href = `${API_URL}/api/auth/google`;
        });
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        UI.clearError(emailInput);
        UI.clearError(passwordInput);

        const email = emailInput.value.trim();
        const password = passwordInput.value;
        let isValid = true;

        if (!Validator.email(email)) {
            UI.showError(emailInput, 'Please enter a valid email');
            isValid = false;
        }
        if (!Validator.required(password)) {
            UI.showError(passwordInput, 'Password is required');
            isValid = false;
        }

        if (!isValid) return;

        const btn = form.querySelector('button[type="submit"]');
        btn.disabled = true;
        btn.textContent = 'Logging in...';

        const result = await Auth.login(email, password);

        if (result.success) {
            UI.showNotification('Login successful!', 'success');
            setTimeout(() => window.location.href = 'dashboard.html', 500);
        } else {
            UI.showNotification(result.error || 'Login failed', 'error');
            btn.disabled = false;
            btn.textContent = 'Log In';
        }
    });

    emailInput.addEventListener('blur', () => {
        if (emailInput.value && !Validator.email(emailInput.value)) {
            UI.showError(emailInput, 'Please enter a valid email');
        } else {
            UI.clearError(emailInput);
        }
    });

    // NOW do the async auth check - event listeners are already attached
    const user = await Auth.waitForAuth();

    if (user) {
        window.location.href = 'dashboard.html';
        return;
    }
});
