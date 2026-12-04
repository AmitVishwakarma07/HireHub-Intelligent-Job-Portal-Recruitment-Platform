# HireHub — Intelligent Job Portal & Recruitment Platform

HireHub connects job seekers with employers through a role-aware recruitment workspace. Candidates can discover and save roles, receive transparent skill-match recommendations, manage resumes, and track applications. Employers can publish and manage openings, review candidates, and record hiring decisions. Administrators moderate listings and reports.

> **Project status:** Working MERN portfolio application. Run locally with MongoDB to use the API-backed features. Cloud hosting, Cloudinary, and production email delivery are not configured.

## Project objectives

- Provide a single, responsive experience for job discovery and hiring.
- Keep candidate records and resumes restricted to their owners, the employer they applied to, and admins.
- Make role permissions and job moderation explicit.
- Explain recommendations with a simple skills-overlap score rather than representing it as trained AI.
- Keep setup and API behavior straightforward to demonstrate and extend.

## Features

### Job seekers
- Search, sort, filter, and paginate approved job listings.
- Apply once per job, attach an owned PDF/DOCX resume, and add an optional cover letter.
- Track application history and status; withdraw applications while still Applied or Under Review.
- Save roles, manage profile and resumes, and review parsed resume details.
- View recommendations ranked by an explainable required-skill overlap.
- Review application counts, monthly activity, and status charts.

### Employers
- Create and edit a company profile.
- Create, edit, pause, reactivate, and delete job listings.
- New listings enter moderation before becoming public.
- Review applicants, view their candidate profiles, download resumes, set statuses, add private notes, and record an interview time.
- Review hiring statistics and application-stage charts.

### Administrators
- View platform statistics, user accounts, job posts, and applications.
- Disable/reactivate accounts.
- Approve or reject job listings and remove postings.
- Review and resolve user-submitted job reports.

### Platform
- JWT authentication, bcrypt password hashing, and role-based API authorization.
- Password-reset token flow (token is returned only in development; production email delivery needs configuration).
- In-app notifications for applications, status changes, and moderation decisions.
- Responsive light/dark theme, loading/empty/error states, and mobile layouts.

## Technology

- **Frontend:** React 18, Vite, JavaScript, Tailwind CSS v4, React Router, Axios, React Icons, Recharts.
- **Backend:** Node.js, Express, Mongoose, MongoDB, JWT, bcryptjs, Multer, `pdf-parse`, Mammoth.
- **Security:** Helmet, CORS allow-list, validated uploads, server-side ownership checks, private resume downloads, and centralized errors.

## Screenshots

### Landing page (mobile)

![HireHub landing page](./frontend/public/screenshots/landing.png)

The seeker and employer dashboards can be explored using the demo accounts below.

## Architecture

```text
Browser (React / Vite)
  ├─ React Router pages and role-protected workspaces
  ├─ Axios API client (Bearer JWT)
  └─ Recharts analytics
       │ /api
       ▼
Express API
  ├─ Authentication, authorization, validation, centralized errors
  ├─ Routes: auth, jobs, applications, resumes, companies, notifications, admin
  ├─ Mongoose models and matching/notification services
  └─ Private local resume storage (not served as static files)
       │
       ▼
MongoDB
```

### Folder structure

```text
backend/
  src/config/       MongoDB connection
  src/middleware/   JWT authorization, uploads, error handling
  src/models/       Mongoose schemas and indexes
  src/routes/       REST endpoints
  src/services/     Notifications
  src/utils/        Matching, parsing, async/error helpers
  test/             Focused unit tests
  uploads/          Private resume files (ignored by Git)
frontend/
  src/App.jsx       Pages, layouts, and role-based workflows
  src/AuthContext.jsx
  src/api.js
  src/styles.css
docs/
  API.md            Endpoint reference
```

## Data model

- **User:** identity, hashed password, role, profile, skills, account state, reset-token metadata.
- **Company:** one employer-owned profile with company description and public details.
- **Job:** company/employer references, searchable title/description, skills, location, salary, deadline, active state, moderation state.
- **Application:** job, candidate, and resume references; unique `(job, applicant)` index prevents duplicate applications. Status, interview time, and employer-only notes are stored here.
- **Resume:** owner, private disk filename, original filename, MIME type, size, extracted text and detected contact/education/skills summary.
- **SavedJob:** candidate/job reference with unique `(user, job)` index.
- **Notification:** recipient, type, message, optional link, and read timestamp.
- **JobReport:** reporter, job, reason, review status, and admin note with a unique `(job, reporter)` index.

MongoDB schema timestamps are enabled. Indexes support unique identity/application/bookmark/report constraints and common job/application lookups.

## Requirements

- Node.js 20+ and npm
- MongoDB 6+ locally or a MongoDB Atlas connection string

## Installation

From the project root:

```powershell
npm install
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

Set `MONGODB_URI` and a long random `JWT_SECRET` in `backend\.env`. The frontend API URL defaults to `http://localhost:5000/api`.

### Start development servers

```powershell
npm run dev
```

Vite runs at `http://localhost:5173`; the API runs at `http://localhost:5000`. API health check: `http://localhost:5000/api/health`.

### Seed demo data

With MongoDB running and `backend\.env` configured:

```powershell
npm run seed
```

Demo accounts (password for each: `HireHubDemo123`):

| Role | Email |
|---|---|
| Job seeker | `seeker@hirehub.demo` |
| Employer | `employer@hirehub.demo` |
| Admin | `admin@hirehub.demo` |

Seeded job postings are approved and available to browse. New employer posts await admin moderation.

### Production build and tests

```powershell
npm run build
npm test
```

The test suite covers skill-match scoring and resume text extraction. Full API integration tests require a running MongoDB instance and are not included in this initial version.

## Environment variables

See [`backend/.env.example`](backend/.env.example) and [`frontend/.env.example`](frontend/.env.example).

| Variable | Purpose |
|---|---|
| `PORT` | Express listening port (default `5000`) |
| `NODE_ENV` | Set to `production` to suppress development reset tokens |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign access tokens |
| `JWT_EXPIRES_IN` | JWT lifetime (default `7d`) |
| `CLIENT_URL` | Allowed frontend origin(s), comma-separated |
| `MAX_RESUME_SIZE_MB` | Resume upload limit (default `5`) |
| `VITE_API_URL` | API URL embedded by Vite |

Never commit `.env` files, credentials, or candidate documents. Resume files are stored under `backend/uploads/` and excluded from Git.

## Authentication and authorization

Registration creates seeker or employer accounts; admin accounts are provisioned out-of-band (for local demos, use the seed script). Passwords are hashed with bcrypt before storage. Login returns a JWT that the frontend stores locally and sends as an `Authorization: Bearer` header. The API checks account status and role for protected endpoints. Ownership checks scope job edits, application visibility, and resume downloads to the relevant account. Resume files are served only through an authorized download endpoint.

In production, use HTTPS, a managed secret store, a mail provider for password reset delivery, rate limiting, and cloud/private object storage for resumes. The current development reset endpoint returns a one-time token only when `NODE_ENV` is not `production`.

## Job-matching approach

For candidate skills `C` and required job skills `R`, the score is:

```text
round(100 × |normalized(C) ∩ normalized(R)| / |normalized(R)|)
```

Skills are trimmed and compared case-insensitively. Recommendations include the matched and missing skill lists and are ordered by score, then recency. A job with no required skills receives a score of 0. This is a deterministic rules-based heuristic, not a trained AI model.

## API reference

See [`docs/API.md`](docs/API.md) for routes, authorization, request details, and response behavior.

## Known gaps and future improvements

- Configure production email for password resets, interview invitations, and notifications.
- Move private resume files to Cloudinary or another private object store; local disk is for development only.
- Add integration tests using an isolated MongoDB test database and end-to-end browser tests.
- Add resume version history and more advanced structured extraction/OCR.
- Add interview calendar invitations, analytics date ranges, and richer candidate pipeline reporting.
- Add request rate limiting, automated dependency scanning, and deployment configuration.
