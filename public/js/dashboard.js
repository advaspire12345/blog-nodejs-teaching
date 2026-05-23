// Dashboard: requires admin login. Lists posts with View / Edit / Delete actions.
document.getElementById('year').textContent = new Date().getFullYear();

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function requireAdmin() {
  const res = await fetch('/api/me');
  const data = await res.json();
  if (!data.isAdmin) {
    window.location.href = '/login';
    return false;
  }
  return true;
}

async function loadBlogs() {
  const res = await fetch('/api/blogs');
  const blogs = await res.json();
  const wrap = document.getElementById('table-wrap');
  const empty = document.getElementById('empty');

  if (!blogs.length) {
    wrap.innerHTML = '';
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';

  wrap.innerHTML = `
    <table class="dashboard-table">
      <thead>
        <tr>
          <th>Title</th>
          <th>Author</th>
          <th>Date</th>
          <th style="width:260px;">Actions</th>
        </tr>
      </thead>
      <tbody>
        ${blogs.map(b => `
          <tr>
            <td>${escapeHtml(b.title)}</td>
            <td>${escapeHtml(b.author)}</td>
            <td>${escapeHtml(b.date)}</td>
            <td>
              <div class="actions">
                <a href="/blog/${encodeURIComponent(b.id)}" class="btn btn-secondary">View</a>
                <a href="/dashboard/edit/${encodeURIComponent(b.id)}" class="btn btn-primary">Edit</a>
                <button class="btn btn-danger" data-delete="${escapeHtml(b.id)}">Delete</button>
              </div>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;

  wrap.querySelectorAll('[data-delete]').forEach(btn => {
    btn.addEventListener('click', () => deletePost(btn.getAttribute('data-delete')));
  });
}

async function deletePost(id) {
  if (!confirm('Delete this post?')) return;
  const res = await fetch(`/api/blogs/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (res.ok) {
    loadBlogs();
  } else {
    alert('Delete failed.');
  }
}

document.getElementById('logout-btn').addEventListener('click', async () => {
  await fetch('/api/logout', { method: 'POST' });
  window.location.href = '/';
});

(async () => {
  if (await requireAdmin()) loadBlogs();
})();
