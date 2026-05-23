// Edit post page: load existing post, prefill the form, PUT changes.
function getIdFromPath() {
  const parts = window.location.pathname.split('/').filter(Boolean);
  return parts[parts.length - 1];
}

(async () => {
  if (!(await requireAdmin())) return;

  const id = getIdFromPath();
  const res = await fetch(`/api/blogs/${encodeURIComponent(id)}`);
  if (!res.ok) {
    showError('Blog not found.');
    return;
  }
  const blog = await res.json();

  const form = document.getElementById('post-form');
  form.title.value            = blog.title || '';
  form.shortDescription.value = blog.shortDescription || '';
  form.author.value           = blog.author || '';
  form.content.value          = blog.content || '';

  // Cover image: show existing, allow replacing via file picker.
  setPreview(form.image, document.getElementById('cover-preview'), blog.image);
  bindImageInput(
    document.getElementById('cover-file'),
    form.image,
    document.getElementById('cover-preview')
  );

  // Author image: show existing, allow replacing via file picker.
  setPreview(form.authorImage, document.getElementById('author-preview'), blog.authorImage);
  bindImageInput(
    document.getElementById('author-file'),
    form.authorImage,
    document.getElementById('author-preview')
  );

  renderSections(blog.sections || []);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = collectFormData(form);

    if (!payload.image) {
      showError('Please choose a cover image.');
      return;
    }

    const upd = await fetch(`/api/blogs/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (upd.ok) {
      window.location.href = '/dashboard';
    } else {
      const data = await upd.json().catch(() => ({}));
      showError(data.error || 'Failed to save changes.');
    }
  });
})();
