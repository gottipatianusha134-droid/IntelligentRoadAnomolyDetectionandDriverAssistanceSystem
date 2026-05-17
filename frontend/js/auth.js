// Uses API.auth from config.js (load config.js before this file)
const AUTH_API = typeof API !== 'undefined' ? API.auth : 'http://localhost:5000/api/auth';

function showAlert(message, type = 'danger') {
    // Use toast notifications if available, fallback to alert box
    if (typeof toast !== 'undefined') {
        const toastType = type === 'success' ? 'success' : type === 'danger' ? 'error' : 'info';
        toast[toastType](message);
        return;
    }

    const box = document.getElementById('alertBox');
    if (box) {
        box.textContent = message;
        box.className = `alert-box alert-${type}`;
        box.style.display = 'block';
        setTimeout(() => box.style.display = 'none', 5000);
    }
}

// Email Validation Real-time Validation (works for both login and register)
const emailInputs = document.querySelectorAll('#email');
emailInputs.forEach(emailInput => {
    const emailStatus = emailInput.parentElement.querySelector('#emailStatus');
    if (!emailStatus) return;

    const emailIcon = emailStatus.querySelector('#emailIcon');
    const emailText = emailStatus.querySelector('#emailText');
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    emailInput.addEventListener('input', (e) => {
        const val = e.target.value;

        if (val === '') {
            emailIcon.innerHTML = '';
            emailText.textContent = '';
            emailInput.classList.remove('valid', 'invalid');
            return;
        }

        if (emailRegex.test(val)) {
            emailIcon.innerHTML = '✓';
            emailIcon.style.color = 'var(--success)';
            emailText.textContent = 'Valid email format';
            emailText.style.color = 'var(--success)';
            emailInput.classList.add('valid');
            emailInput.classList.remove('invalid');
        } else {
            emailIcon.innerHTML = '✕';
            emailIcon.style.color = 'var(--danger)';
            emailText.textContent = 'Invalid email format';
            emailText.style.color = 'var(--danger)';
            emailInput.classList.add('invalid');
            emailInput.classList.remove('valid');
        }
    });
});

// Password Strength Real-time Validation
const passwordInput = document.getElementById('password');
if (passwordInput && document.getElementById('req-len')) {
    passwordInput.addEventListener('input', (e) => {
        const val = e.target.value;
        let score = 0;

        // Validations
        const hasLen = val.length >= 8;
        const hasUpper = /[A-Z]/.test(val);
        const hasNum = /\d/.test(val);
        const hasSpec = /[@$!%*?&]/.test(val);

        // Update UI Text
        document.getElementById('req-len').className = hasLen ? 'valid' : 'invalid';
        document.getElementById('req-len').textContent = hasLen ? 'Minimum 8 characters' : 'Minimum 8 characters';

        document.getElementById('req-upper').className = hasUpper ? 'valid' : 'invalid';
        document.getElementById('req-upper').textContent = hasUpper ? 'At least 1 uppercase letter' : 'At least 1 uppercase letter';

        document.getElementById('req-num').className = hasNum ? 'valid' : 'invalid';
        document.getElementById('req-num').textContent = hasNum ? 'At least 1 number' : 'At least 1 number';

        document.getElementById('req-spec').className = hasSpec ? 'valid' : 'invalid';
        document.getElementById('req-spec').textContent = hasSpec ? 'At least 1 special character' : 'At least 1 special character';

        // Update Bars
        if (hasLen) score++;
        if (hasUpper && hasNum) score++;
        if (hasSpec) score++;

        const b1 = document.getElementById('strength-1');
        const b2 = document.getElementById('strength-2');
        const b3 = document.getElementById('strength-3');

        b1.style.background = score >= 1 ? 'var(--danger)' : 'transparent';
        b2.style.background = score >= 2 ? 'var(--warning)' : 'transparent';
        b3.style.background = score >= 3 ? 'var(--success)' : 'transparent';
    });
}

// Registration
const registerForm = document.getElementById('registerForm');
if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const submitBtn = registerForm.querySelector('button[type="submit"]');
        const username = document.getElementById('username').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;

        // Add loading state
        submitBtn.classList.add('loading');
        submitBtn.innerHTML = '<span class="spinner"></span> Creating Account...';
        submitBtn.disabled = true;

        try {
            const res = await fetch(`${AUTH_API}/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, email, password })
            });
            const data = await res.json();

            if (res.ok) {
                showAlert("Initialization Successful! Redirecting to Portal...", "success");
                setTimeout(() => window.location.href = 'login.html', 2000);
            } else {
                showAlert(`Error: ${data.message}`);
            }
        } catch (err) {
            showAlert("Gateway Offline. Ensure Backend is running.");
        } finally {
            // Remove loading state
            submitBtn.classList.remove('loading');
            submitBtn.innerHTML = 'Create Account';
            submitBtn.disabled = false;
        }
    });
}

// Login
const loginForm = document.getElementById('loginForm');
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const submitBtn = loginForm.querySelector('button[type="submit"]');
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;

        // Add loading state
        submitBtn.classList.add('loading');
        submitBtn.innerHTML = '<span class="spinner"></span> Signing In...';
        submitBtn.disabled = true;

        try {
            const res = await fetch(`${AUTH_API}/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const data = await res.json();

            if (res.ok) {
                localStorage.setItem('token', data.token);
                localStorage.setItem('user', JSON.stringify(data.user));
                window.location.href = 'dashboard.html';
            } else {
                showAlert(`Authentication Failed: ${data.message}`);
            }
        } catch (err) {
            showAlert("Gateway Offline. Ensure Backend is running.");
        } finally {
            // Remove loading state
            submitBtn.classList.remove('loading');
            submitBtn.innerHTML = 'Sign In';
            submitBtn.disabled = false;
        }
    });
}
