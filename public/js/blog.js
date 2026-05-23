// Blog detail page: read id from /blog/:id URL, fetch the blog, render it.
document.getElementById('year').textContent = new Date().getFullYear();

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getIdFromPath() {
  // URL is "/blog/<id>" — take the last segment.
  const parts = window.location.pathname.split('/').filter(Boolean);
  return parts[parts.length - 1];
}

async function loadBlog() {
  const id = getIdFromPath();
  const res = await fetch(`/api/blogs/${encodeURIComponent(id)}`);

  if (!res.ok) {
    const err = document.getElementById('blog-error');
    err.textContent = 'Blog not found.';
    err.style.display = 'block';
    return;
  }

  const blog = await res.json();
  document.title = blog.title;

  const sectionsHtml = (blog.sections || []).map(sec => `
    <section class="blog-section">
      ${sec.subtitle ? `<h3>${escapeHtml(sec.subtitle)}</h3>` : ''}
      ${sec.image ? `<img src="${escapeHtml(sec.image)}" alt="${escapeHtml(sec.subtitle || '')}" />` : ''}
      ${sec.body ? `<p>${escapeHtml(sec.body)}</p>` : ''}
    </section>
  `).join('');

  document.getElementById('blog-content').innerHTML = `
    <img src="${escapeHtml(blog.image)}" alt="${escapeHtml(blog.title)}" class="blog-hero" />
    <h1 class="blog-title">${escapeHtml(blog.title)}</h1>
    <div class="blog-meta">
      ${blog.authorImage
        ? `<img class="author-avatar" src="${escapeHtml(blog.authorImage)}" alt="${escapeHtml(blog.author)}" />`
        : ''}
      <span>By ${escapeHtml(blog.author)} &middot; ${escapeHtml(blog.date)}</span>
    </div>
    <p>${escapeHtml(blog.content)}</p>
    ${sectionsHtml}
  `;
}

loadBlog();
