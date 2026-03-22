const API = "http://localhost:5000/api/auth";

document.addEventListener('DOMContentLoaded', () => {

    const loginSection = document.getElementById('login-section');
    const signupSection = document.getElementById('signup-section');

    const goToSignupBtn = document.getElementById('go-to-signup');
    const goToLoginBtn = document.getElementById('go-to-login');

    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');

    function switchForm(targetForm, currentForm) {
        currentForm.classList.add('fade-out');

        setTimeout(() => {
            currentForm.classList.remove('active', 'fade-out');
            targetForm.classList.add('active');
        }, 400);
    }

    goToSignupBtn.addEventListener('click', (event) => {
        event.preventDefault();
        switchForm(signupSection, loginSection);
    });

    goToLoginBtn.addEventListener('click', (event) => {
        event.preventDefault();
        switchForm(loginSection, signupSection);
    });

    loginForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const btn = loginForm.querySelector('button');
        btn.classList.add('loading');

        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;

        try {
            const res = await fetch(`${API}/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            });

            const data = await res.json();
            btn.classList.remove('loading');

            if (data.token) {
                localStorage.setItem("token", data.token);
                alert("Login Successful ✅");
            } else {
                alert(data.message || "Login Failed ❌");
            }

        } catch (err) {
            btn.classList.remove('loading');
            console.error(err);
            alert("Server error ❌");
        }
    });

    signupForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const btn = signupForm.querySelector('button');
        btn.classList.add('loading');

        const name = document.getElementById('signup-name').value;
        const email = document.getElementById('signup-email').value;
        const password = document.getElementById('signup-password').value;

        try {
            const res = await fetch(`${API}/signup`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ name, email, password })
            });

            const data = await res.json();
            btn.classList.remove('loading');

            if (res.ok) {
                alert("Signup Successful ✅");
                switchForm(loginSection, signupSection);
                signupForm.reset();
            } else {
                alert(data.message || "Signup Failed ❌");
            }

        } catch (err) {
            btn.classList.remove('loading');
            console.error(err);
            alert("Server error ❌");
        }
    });

});