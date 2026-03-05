
import { Auth, Validator, UI } from './common.js';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

document.addEventListener('DOMContentLoaded', async () => {
    const form = document.getElementById('register-form');
    const usernameInput = document.getElementById('username');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const confirmInput = document.getElementById('confirm-password');
    const googleBtn = document.getElementById('google-login');

    // attach event listeners IMMEDIATELY before any async calls
    // this prevents form submission if user clicks before waitForAuth completes

    // google oauth signup (same endpoint as login)
    if (googleBtn) {
        googleBtn.addEventListener('click', () => {
            window.location.href = `${API_URL}/api/auth/google`;
        });
    }

    const strengthDiv = document.createElement('div');
    strengthDiv.className = 'password-strength';
    strengthDiv.innerHTML = '<div class="password-strength-fill"></div>';
    passwordInput.parentNode.appendChild(strengthDiv);

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        [usernameInput, emailInput, passwordInput, confirmInput].forEach(el => UI.clearError(el));

        let isValid = true;

        if (!Validator.username(usernameInput.value)) {
            UI.showError(usernameInput, 'Username: 3-20 chars, letters/numbers/underscore');
            isValid = false;
        }
        if (!Validator.email(emailInput.value)) {
            UI.showError(emailInput, 'Please enter a valid email');
            isValid = false;
        }
        if (!Validator.password(passwordInput.value)) {
            UI.showError(passwordInput, 'Password must be at least 8 characters');
            isValid = false;
        }
        if (passwordInput.value !== confirmInput.value) {
            UI.showError(confirmInput, 'Passwords do not match');
            isValid = false;
        }
        if (!form.querySelector('input[name="terms"]').checked) {
            UI.showNotification('Please accept the Terms of Service', 'warning');
            isValid = false;
        }

        if (!isValid) return;

        const btn = form.querySelector('button[type="submit"]');
        btn.disabled = true;
        btn.textContent = 'Creating account...';

        const result = await Auth.register(
            emailInput.value.trim(),
            passwordInput.value,
            usernameInput.value.trim()
        );

        if (result.success) {
            UI.showNotification('Account created!', 'success');
            setTimeout(() => location.reload(), 1000);
        } else {
            UI.showNotification(result.error || 'Registration failed', 'error');
            btn.disabled = false;
            btn.textContent = 'Create Account';
        }
    });

    passwordInput.addEventListener('input', () => {
        const strength = Validator.passwordStrength(passwordInput.value);
        const fill = strengthDiv.querySelector('.password-strength-fill');
        fill.className = `password-strength-fill ${strength}`;
    });

    // NOW do the async auth check - event listeners are already attached
    const user = await Auth.waitForAuth();

    if (user) {
        window.location.href = 'dashboard.html';
        return;
    }
});
