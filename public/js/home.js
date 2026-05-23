// Home page: fetch all blogs and render the card grid.
document.getElementById('year').textContent = new Date().getFullYear();

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function loadBlogs() {
  const res = await fetch('/api/blogs');
  const blogs = await res.json();

  const grid = document.getElementById('card-grid');
  const empty = document.getElementById('empty');

  if (!blogs.length) {
    empty.style.display = 'block';
    return;
  }

  grid.innerHTML = blogs.map(blog => `
    <article class="card">
      <a href="/blog/${encodeURIComponent(blog.id)}">
        <img src="${escapeHtml(blog.image)}" alt="${escapeHtml(blog.title)}" />
        <div class="card-body">
          <h2>${escapeHtml(blog.title)}</h2>
          <p>${escapeHtml(blog.shortDescription)}</p>
          <div class="card-meta">
            ${blog.authorImage
              ? `<img class="author-avatar" src="${escapeHtml(blog.authorImage)}" alt="${escapeHtml(blog.author)}" />`
              : '<div class="author-avatar"></div>'}
            <div class="meta-text">
              <span class="meta-author">${escapeHtml(blog.author)}</span>
              <span class="meta-date">${escapeHtml(blog.date)}</span>
            </div>
          </div>
        </div>
      </a>
    </article>
  `).join('');
}

loadBlogs();
