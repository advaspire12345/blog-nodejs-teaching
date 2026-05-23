// New post page: render empty sections, POST form data on submit.
(async () => {
  if (!(await requireAdmin())) return;
  renderSections([]);

  const form = document.getElementById('post-form');

  // Cover image picker.
  bindImageInput(
    document.getElementById('cover-file'),
    form.image,
    document.getElementById('cover-preview')
  );
  // Author image picker.
  bindImageInput(
    document.getElementById('author-file'),
    form.authorImage,
    document.getElementById('author-preview')
  );

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = collectFormData(form);

    if (!payload.image) {
      showError('Please choose a cover image.');
      return;
    }

    const res = await fetch('/api/blogs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (res.ok) {
      window.location.href = '/dashboard';
    } else {
      const data = await res.json().catch(() => ({}));
      showError(data.error || 'Failed to create post.');
    }
  });
})();
