// Simple teaching blog server.
// - Serves static HTML/CSS/JS from /public
// - Provides a small JSON API the frontend calls with fetch()
// - Stores posts in data/blogs.json
const express = require('express');
const session = require('express-session');
const multer = require('multer');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

const DB_FILE = path.join(__dirname, 'data', 'blogs.json');
const PUBLIC_DIR = path.join(__dirname, 'public');
const UPLOAD_DIR = path.join(PUBLIC_DIR, 'images');

// Make sure the upload directory exists before multer tries to write to it.
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Hard-coded admin credentials (teaching demo only — do not do this in real apps).
const ADMIN_USER = 'admin12';
const ADMIN_PASS = 'abc123';

// ---------- Middleware ----------
app.use(express.json());
app.use(session({
  secret: 'teaching-blog-secret',
  resave: false,
  saveUninitialized: false
}));

// Require admin session for protected API routes.
function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) return next();
  res.status(401).json({ error: 'Not authenticated' });
}

// ---------- File uploads (multer) ----------
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => {
      // Keep the original extension, build a unique name to avoid collisions.
      const ext = (path.extname(file.originalname) || '').toLowerCase().slice(0, 10);
      const safeExt = /^\.[a-z0-9]+$/.test(ext) ? ext : '.img';
      const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${safeExt}`;
      cb(null, name);
    }
  }),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
  fileFilter: (req, file, cb) => {
    if (/^image\//.test(file.mimetype)) cb(null, true);
    else cb(new Error('Only image files are allowed'));
  }
});

// ---------- JSON "database" helpers ----------
function loadBlogs() {
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
}
function saveBlogs(blogs) {
  fs.writeFileSync(DB_FILE, JSON.stringify(blogs, null, 2));
}
function nextId(blogs) {
  const ids = blogs.map(b => parseInt(b.id, 10)).filter(n => !isNaN(n));
  return String((ids.length ? Math.max(...ids) : 0) + 1);
}

// ---------- Image filename management ----------
// Files are saved by multer with temporary names. When a blog is created or
// updated, we rename them so the on-disk name reflects what the file IS:
//   <id>cover.<ext>      — cover image
//   <id>author.<ext>     — author avatar
//   <id>section<N>.<ext> — Nth section image (1-based)
// External http(s):// URLs (e.g. Unsplash) are left unchanged.

// Remove every canonical image file belonging to a blog id.
function removeAllCanonicalForId(id) {
  if (!fs.existsSync(UPLOAD_DIR)) return;
  const re = new RegExp(`^${escapeRegExp(String(id))}(cover|author|section\\d+)\\.`);
  for (const file of fs.readdirSync(UPLOAD_DIR)) {
    if (re.test(file)) {
      try { fs.unlinkSync(path.join(UPLOAD_DIR, file)); } catch {}
    }
  }
}
function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Rename a blog's uploaded files into canonical id-based names.
// Two phases so we can safely handle reorders and replacements:
//   1) Move every referenced local file to a __tmp-* name
//   2) Delete leftover canonical files (orphans from removed sections, etc.)
//   3) Move temps to final canonical names
function applyImageRenames(blog) {
  const slots = [
    { kind: 'cover',  getUrl: () => blog.image,       setUrl: (u) => { blog.image = u; } },
    { kind: 'author', getUrl: () => blog.authorImage, setUrl: (u) => { blog.authorImage = u; } }
  ];
  (blog.sections || []).forEach((s, i) => {
    slots.push({
      kind: `section${i + 1}`,
      getUrl: () => s.image,
      setUrl: (u) => { s.image = u; }
    });
  });

  // Phase 1: move every local file we still reference to a temp name.
  for (const slot of slots) {
    const url = slot.getUrl() || '';
    if (!url.startsWith('/images/')) continue;
    const filename = url.slice('/images/'.length);
    const fromPath = path.join(UPLOAD_DIR, filename);
    if (!fs.existsSync(fromPath)) continue;
    const ext = (path.extname(filename) || '').toLowerCase();
    slot.ext = ext;
    slot.tempName = `__tmp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
    fs.renameSync(fromPath, path.join(UPLOAD_DIR, slot.tempName));
  }

  // Phase 2: kill any leftover canonical files for this id (orphans).
  removeAllCanonicalForId(blog.id);

  // Phase 3: move temps to their final canonical names.
  for (const slot of slots) {
    if (!slot.tempName) continue;
    const finalName = `${blog.id}${slot.kind}${slot.ext}`;
    const finalPath = path.join(UPLOAD_DIR, finalName);
    fs.renameSync(path.join(UPLOAD_DIR, slot.tempName), finalPath);
    slot.setUrl(`/images/${finalName}`);
  }

  return blog;
}

// ---------- API: auth ----------
app.post('/api/login', (req, res) => {
  const { username, password } = req.body || {};
  if (username === ADMIN_USER && password === ADMIN_PASS) {
    req.session.isAdmin = true;
    return res.json({ ok: true });
  }
  res.status(401).json({ error: 'Invalid username or password.' });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get('/api/me', (req, res) => {
  res.json({ isAdmin: !!(req.session && req.session.isAdmin) });
});

// ---------- API: image upload ----------
// POST /api/upload (admin only) — multipart form-data with field name "file".
// Returns { url: "/images/<saved-filename>" } that the frontend stores as the image field.
app.post('/api/upload', requireAdmin, (req, res) => {
  upload.single('file')(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    res.json({ url: `/images/${req.file.filename}` });
  });
});

// ---------- API: blogs ----------
app.get('/api/blogs', (req, res) => {
  res.json(loadBlogs());
});

app.get('/api/blogs/:id', (req, res) => {
  const blog = loadBlogs().find(b => b.id === req.params.id);
  if (!blog) return res.status(404).json({ error: 'Blog not found' });
  res.json(blog);
});

app.post('/api/blogs', requireAdmin, (req, res) => {
  const blogs = loadBlogs();
  const { title, shortDescription, author, authorImage, image, content, sections } = req.body || {};
  const blog = {
    id: nextId(blogs),
    title: title || '',
    shortDescription: shortDescription || '',
    author: author || '',
    authorImage: authorImage || '',
    date: new Date().toISOString().slice(0, 10),
    image: image || '',
    content: content || '',
    sections: Array.isArray(sections) ? sections.filter(hasSectionContent) : []
  };
  applyImageRenames(blog);
  blogs.push(blog);
  saveBlogs(blogs);
  res.json(blog);
});

app.put('/api/blogs/:id', requireAdmin, (req, res) => {
  const blogs = loadBlogs();
  const idx = blogs.findIndex(b => b.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Blog not found' });

  const { title, shortDescription, author, authorImage, image, content, sections } = req.body || {};
  const updated = {
    ...blogs[idx],
    title: title ?? blogs[idx].title,
    shortDescription: shortDescription ?? blogs[idx].shortDescription,
    author: author ?? blogs[idx].author,
    authorImage: authorImage ?? blogs[idx].authorImage ?? '',
    image: image ?? blogs[idx].image,
    content: content ?? blogs[idx].content,
    sections: Array.isArray(sections) ? sections.filter(hasSectionContent) : blogs[idx].sections
  };
  applyImageRenames(updated);
  blogs[idx] = updated;
  saveBlogs(blogs);
  res.json(blogs[idx]);
});

app.delete('/api/blogs/:id', requireAdmin, (req, res) => {
  const before = loadBlogs();
  const after = before.filter(b => b.id !== req.params.id);
  if (after.length === before.length) return res.status(404).json({ error: 'Blog not found' });
  removeAllCanonicalForId(req.params.id);
  saveBlogs(after);
  res.json({ ok: true });
});

function hasSectionContent(s) {
  return s && (s.subtitle || s.image || s.body);
}

// ---------- Pretty URL routes: serve static HTML files ----------
// (The actual rendering happens in the page's JS using the API.)
app.get('/',                       (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'index.html')));
app.get('/blog/:id',               (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'blog.html')));
app.get('/login',                  (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'login.html')));
app.get('/dashboard',              (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'dashboard.html')));
app.get('/dashboard/new',          (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'new.html')));
app.get('/dashboard/edit/:id',     (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'edit.html')));

// Static assets (CSS, JS, images) — placed AFTER the page routes so /blog/:id
// hits our handler instead of looking for a literal file.
app.use(express.static(PUBLIC_DIR));

app.listen(PORT, () => {
  console.log(`Blog running at http://localhost:${PORT}`);
});
