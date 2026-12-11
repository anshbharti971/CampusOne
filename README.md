CampusOne
CampusOne is a multi-college campus management platform. A platform owner onboards colleges; each college manages its own departments, courses, subjects, students and faculty; faculty and students use dashboards for attendance, assignments, quizzes, marks, timetable and announcements. Data of one college is isolated from every other college.

Features
Four roles: platform (super admin), college (college admin), faculty, student

Multi-tenant isolation: every record is scoped to its college and checked on every request

Departments, courses, subjects, academic sessions

Students and faculty management with Excel template download and bulk import

Attendance (single and bulk), marks and examinations, timetable

Assignments with file upload and student submissions, study notes

Quizzes with auto-scoring (correct answers are never sent to students; one attempt per student)

Announcements, notifications, support tickets, activity logs

Role-based dashboards with charts

Optional AI study assistant for students and faculty (no access to any records)

Password reset by email

Tech Stack
Backend: Node.js, Express, MongoDB (Mongoose), JWT, bcrypt, Multer, Nodemailer, ExcelJS

Security: Helmet, CORS whitelist, express-rate-limit

Frontend: React (Vite)

Project Structure
text
CampusOne/
  backend/
    server.js
    config/            database connection
    controllers/       auth, people, bulk import, stats, AI, upload, resources
    middleware/        auth (protect/authorize), error handler
    models/            Mongoose models
    routes/            index.js, resources.js, defs.js (generic CRUD definitions)
    utils/             seed, mailer, logging, helpers
    tests/             isolation test
  frontend/
Getting Started
Prerequisites
Node.js 18 or newer

A MongoDB database (local or MongoDB Atlas)

Backend
bash
cd backend
npm install
Create backend/.env:

env
MONGO_URI=mongodb://localhost:27017/campusone
JWT_SECRET=replace-with-a-random-string-of-at-least-32-characters
JWT_EXPIRES_IN=1d
PORT=5000
CLIENT_URL=http://localhost:5173
NODE_ENV=development

# First platform admin (password: minimum 10 characters)
PLATFORM_EMAIL=admin@example.com
PLATFORM_PASSWORD=choose-a-strong-password
PLATFORM_NAME=Platform Admin

# Email (needed for account and password-reset emails)
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
MAIL_FROM=CampusOne <no-reply@example.com>

# Optional AI assistant
AI_API_URL=
AI_API_KEY=
AI_MODEL=gpt-4o-mini
Create the platform admin and start the server:

bash
npm run seed
npm start
The API runs on http://localhost:5000. Health check: GET /api/health.

Note: npm run seed does nothing if a platform user with that email already exists. To change the platform email or password, delete the old platform user from the users collection and run the seed again.

Frontend
bash
cd frontend
npm install
npm run dev
The app runs on http://localhost:5173.

Roles and Access
Role	Can do
platform	Create and manage colleges, view platform-wide stats, announcements and tickets
college	Manage departments, courses, subjects, students, faculty, timetable; bulk import people
faculty	Manage assignments, notes, quizzes, exams, marks and attendance for own subjects
student	View own subjects, submit assignments, attempt quizzes, view own marks and attendance
Bulk Import (Students and Faculty)
College admins can download an Excel template from the Students or Faculty page, fill it in, and upload it. Rows are validated and accounts are created in bulk.

GET /api/students/template, POST /api/students/bulk

GET /api/faculty/template, POST /api/faculty/bulk

Testing
The isolation test checks that one college cannot see or modify another college's data. It creates new colleges and a department, so run it only against a test database, never production data.

bash
# terminal 1
cd backend
npm start

# terminal 2 (Windows)
cd backend
set PLATFORM_EMAIL=admin@example.com
set "PLATFORM_PASSWORD=your-password"
npm test
All checks should print PASS.

Security Notes
JWT_SECRET must be at least 32 characters or the server will not start

Tokens stop working after a password change

Rate limits on login, password reset, uploads, AI chat and the API overall

Uploads: type whitelist, random file names, 10 MB limit, served as downloads

Stored file links are accepted only if they point to an uploaded file

Login and password inputs are type-checked against NoSQL injection

Errors hide internal details in production

Deployment Checklist
Set NODE_ENV=production

Use a new, long, random JWT_SECRET

Set CLIENT_URL to your real site address only

Use a separate production database with a strong password and restricted network access

Configure SMTP, otherwise password-reset emails are not sent

Serve the site over HTTPS only

Never commit .env to git

Use a strong, unique password for the platform admin

Do not copy test colleges or users into production