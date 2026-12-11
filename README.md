# CampusOne – Smart Department Academic Management System with AI Assistant

Full-stack MERN app: Platform Admin → Colleges → Faculty / Students, with strict college data isolation, JWT auth, role-based authorization, AI assistant, analytics and CSV export.

## Structure
```
backend/   Express + Mongoose API (config, controllers, models, routes, middleware, utils, uploads, tests)
frontend/  React + Vite (components, pages, layouts, context, services, hooks, routes, styles)
```

## Setup (local)
Requirements: Node 18+, MongoDB running locally or an Atlas URI.

```bash
# 1. Backend
cd backend
cp .env.example .env      # set MONGO_URI, JWT_SECRET (32+ chars), PLATFORM_EMAIL, PLATFORM_PASSWORD (10+ chars)
npm install
npm run seed              # creates the first Platform User (no default credentials exist)
npm run dev               # http://localhost:5000

# 2. Frontend (new terminal)
cd frontend
cp .env.example .env
npm install
npm run dev               # http://localhost:5173
```

## First-use flow
1. Landing page → **User Login** → sign in with the seeded platform account.
2. **Colleges → Add**: creates the college and its administrator. A temporary password is shown once (and emailed if SMTP is set).
3. **College Login** (college code + admin email/password) → portal offers *Student Login*, *Faculty Login*, *College Administration*.
4. As college admin: add Departments → Courses → Faculty → Subjects (assign faculty) → Students.
5. Faculty: add notes, assignments, quizzes, exams, mark attendance, enter marks. Students: view notes, submit assignments, attempt quizzes, see attendance and marks.

## Security design
- bcrypt (12 rounds) hashing; JWT; passwords/tokens never returned (`select:false` + toJSON stripping).
- Every request passes `protect` (loads user, checks active user and active college) and per-route role checks.
- Every query is scoped by `college` from the **token's user**, never from client input. Referenced IDs (department, course, subject, student...) are verified to belong to the same college.
- Faculty are limited to subjects assigned to them; students to their own course/semester subjects and their own attendance/marks/submissions. Students cannot write marks or attendance.
- Request bodies are whitelisted per resource; query filters/sort are whitelisted (no operator injection).
- Rate limits on login, recovery, password change and AI. Helmet, strict CORS, upload type/size whitelist with random filenames.
- Activity logs for create/update/delete/login. Dashboard numbers come from database aggregation.

## Tests
`npm start` the API against a **test database**, then:
```bash
cd backend && API=http://localhost:5000/api PLATFORM_EMAIL=... PLATFORM_PASSWORD=... npm test
```
Checks login, college A/B isolation (read and write), college cannot create colleges, unauthenticated access blocked. Also manually test faculty/student permissions with the UI.

## AI assistant
Set `AI_API_URL`, `AI_API_KEY`, `AI_MODEL` (any OpenAI-compatible chat completions API). The model gets no database records, only the user's chat text. If unset or failing, the assistant shows a notice and the rest of the app keeps working.

## Deployment
- **Database**: MongoDB Atlas; set `MONGO_URI`.
- **Backend** (Render/Railway/VPS): root `backend`, build `npm install`, start `npm start`. Set `NODE_ENV=production`, `JWT_SECRET`, `MONGO_URI`, `CLIENT_URL=https://your-frontend`, SMTP and AI vars. Run `npm run seed` once. Uploads use local disk; on ephemeral hosts attach a persistent disk or swap `uploadController.js` for Cloudinary/S3.
- **Frontend** (Vercel/Netlify): root `frontend`, build `npm run build`, output `dist`, env `VITE_API_URL=https://your-api/api`. Add an SPA rewrite of all paths to `/index.html`.
- Serve everything over HTTPS.

## Notes / extension points
- Platform settings page and PDF export are not included; CSV export is on every table.
- JWT is kept in localStorage for simplicity; for higher security move to httpOnly cookies.
