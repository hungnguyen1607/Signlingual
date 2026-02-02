
import { Auth, Validator, UI } from './common.js';

document.addEventListener('DOMContentLoaded', async () => {
    const form = document.getElementById('login-form');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');

    const user = await Auth.waitForAuth();

    if (user) {
        window.location.href = 'dashboard.html';
        return;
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
});
