# Teaching Blog (Node.js + Express)

A small teaching project showing how to build a blog with:

- **Node.js + Express** for the server + JSON API
- **Pure HTML / CSS / JavaScript** on the frontend (no template engine, no framework)
- **JSON file** (`data/blogs.json`) as a tiny "database"
- **express-session** for a simple admin login

## Features

- Home page with a responsive card grid (image, title, short description, author, date).
- Click a card to read the full post (with extra images, subtitles, and section content).
- Admin **dashboard** with full CRUD (create / read / update / delete) on blog posts.
- Login-protected dashboard.

## Run it

```bash
npm install
npm start
```

Then open <http://localhost:3000>.

## Admin Login

Visit <http://localhost:3000/login> and use:

- **Username:** `admin12`
- **Password:** `abc123`

Then you can create, edit and delete posts from the dashboard.

## Project Structure

```
blog-nodejs-teaching/
├── server.js                 # Express app: static files + JSON API
├── package.json
├── data/
│   └── blogs.json            # JSON "database" with 3 example posts
└── public/
    ├── index.html            # Home page (card grid)
    ├── blog.html             # Single post page
    ├── login.html
    ├── dashboard.html        # Admin list view
    ├── new.html              # Create form
    ├── edit.html             # Edit form
    ├── css/
    │   └── style.css
    └── js/
        ├── home.js
        ├── blog.js
        ├── login.js
        ├── dashboard.js
        ├── form-shared.js    # helpers shared by new.js & edit.js
        ├── new.js
        └── edit.js
```

## JSON API

| Method | Path                | Description                | Auth  |
|--------|---------------------|----------------------------|-------|
| GET    | /api/blogs          | List all posts             | —     |
| GET    | /api/blogs/:id      | Get one post               | —     |
| POST   | /api/blogs          | Create a post              | admin |
| PUT    | /api/blogs/:id      | Update a post              | admin |
| DELETE | /api/blogs/:id      | Delete a post              | admin |
| POST   | /api/login          | Log in (sets session)      | —     |
| POST   | /api/logout         | Log out                    | —     |
| GET    | /api/me             | `{ isAdmin: boolean }`     | —     |

## Notes for Students

- The admin credentials and session secret are hard-coded for simplicity. In a real app, use environment variables and a real password hash (e.g. `bcrypt`).
- The JSON "database" is fine for teaching, but it does not support concurrent writes. For real apps, switch to SQLite, Postgres, or MongoDB.
- Images are loaded by URL. To upload files instead, add `multer` and serve uploads from `public/uploads/`.
- The frontend uses no framework — just `fetch()` and DOM manipulation — so you can see exactly what each page does.
