// Shared helpers used by both new.html and edit.html.
document.getElementById('year').textContent = new Date().getFullYear();

async function requireAdmin() {
  const res = await fetch('/api/me');
  const data = await res.json();
  if (!data.isAdmin) {
    window.location.href = '/login';
    return false;
  }
  return true;
}

// Upload one File to the server. Returns the public URL (e.g. "/images/123.jpg").
async function uploadFile(file) {
  const fd = new FormData();
  fd.append('file', file);
  const res = await fetch('/api/upload', { method: 'POST', body: fd });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Upload failed');
  }
  const data = await res.json();
  return data.url;
}

// Wire a file input → hidden URL field + <img> preview.
// On file pick, uploads the file and stores the returned URL in the hidden field.
function bindImageInput(fileInput, hiddenInput, previewImg, statusEl) {
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;

    if (statusEl) { statusEl.classList.remove('error'); statusEl.textContent = 'Uploading…'; }
    try {
      const url = await uploadFile(file);
      hiddenInput.value = url;
      previewImg.src = url;
      previewImg.style.display = 'block';
      if (statusEl) statusEl.textContent = 'Uploaded.';
    } catch (err) {
      if (statusEl) { statusEl.classList.add('error'); statusEl.textContent = err.message; }
      fileInput.value = ''; // let the user retry
    }
  });
}

// Show an existing image URL in the preview (used by the edit page).
function setPreview(hiddenInput, previewImg, url) {
  if (!url) return;
  hiddenInput.value = url;
  previewImg.src = url;
  previewImg.style.display = 'block';
}

// Render 3 section blocks. `existing` is an optional array of {subtitle,image,body}.
// Each section image becomes a file picker that uploads on change.
function renderSections(existing) {
  existing = existing || [];
  const html = [0, 1, 2].map(i => `
    <div class="section-block" data-index="${i}">
      <h4>Section ${i + 1}</h4>
      <div class="form-group">
        <label>Subtitle</label>
        <input type="text" data-section="subtitle" />
      </div>
      <div class="form-group">
        <label>Image</label>
        <input type="file" accept="image/*" data-section-file />
        <input type="hidden" data-section="image" />
        <img class="preview-img" data-section-preview style="display:none;" alt="" />
        <div class="upload-status" data-section-status></div>
      </div>
      <div class="form-group">
        <label>Body</label>
        <textarea data-section="body"></textarea>
      </div>
    </div>
  `).join('');
  document.getElementById('sections').innerHTML = html;

  // Prefill existing values + wire each section's file input.
  document.querySelectorAll('#sections .section-block').forEach((block, i) => {
    const s = existing[i] || { subtitle: '', image: '', body: '' };
    block.querySelector('[data-section="subtitle"]').value = s.subtitle || '';
    block.querySelector('[data-section="body"]').value = s.body || '';

    const hidden  = block.querySelector('[data-section="image"]');
    const preview = block.querySelector('[data-section-preview]');
    const file    = block.querySelector('[data-section-file]');
    const status  = block.querySelector('[data-section-status]');

    if (s.image) setPreview(hidden, preview, s.image);
    bindImageInput(file, hidden, preview, status);
  });
}

// Collect the 3 section blocks into an array, dropping empty ones.
function collectSections() {
  const blocks = document.querySelectorAll('#sections .section-block');
  const sections = [];
  blocks.forEach(block => {
    const subtitle = block.querySelector('[data-section="subtitle"]').value.trim();
    const image    = block.querySelector('[data-section="image"]').value.trim();
    const body     = block.querySelector('[data-section="body"]').value.trim();
    if (subtitle || image || body) sections.push({ subtitle, image, body });
  });
  return sections;
}

function collectFormData(form) {
  return {
    title: form.title.value.trim(),
    shortDescription: form.shortDescription.value.trim(),
    author: form.author.value.trim(),
    authorImage: form.authorImage.value.trim(),
    image: form.image.value.trim(),
    content: form.content.value.trim(),
    sections: collectSections()
  };
}

function showError(msg) {
  const el = document.getElementById('form-error');
  el.textContent = msg;
  el.style.display = 'block';
}
