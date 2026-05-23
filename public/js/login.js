// Login page: POST credentials to /api/login.
document.getElementById('year').textContent = new Date().getFullYear();

const form = document.getElementById('login-form');
const errorBox = document.getElementById('login-error');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorBox.style.display = 'none';

  const username = form.username.value.trim();
  const password = form.password.value;

  const res = await fetch('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });

  if (res.ok) {
    window.location.href = '/dashboard';
  } else {
    const data = await res.json().catch(() => ({}));
    errorBox.textContent = data.error || 'Login failed.';
    errorBox.style.display = 'block';
  }
});
