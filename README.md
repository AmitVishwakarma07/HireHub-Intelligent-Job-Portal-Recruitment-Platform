# HireHub

HireHub is a job search and recruitment app built with the MERN stack. It gives job seekers a place to find roles, keep track of applications, and manage resumes. Employers can publish openings and follow candidates through the hiring process. Admins can review job posts and reports.

This is a portfolio project, designed to be easy to run locally and extend. The app uses real API endpoints and MongoDB-backed data; it is not just a static dashboard demo.

## Screenshots

The screenshots below show the responsive interface with sample listing and dashboard content.

### Landing page

![HireHub landing page](./frontend/public/screenshots/landing.png)

### Browse jobs

![HireHub job listings](./frontend/public/screenshots/jobs.png)

### Job seeker dashboard

![HireHub job seeker dashboard](./frontend/public/screenshots/seeker-dashboard.png)

### Employer dashboard

![HireHub employer dashboard](./frontend/public/screenshots/employer-dashboard.png)

## What you can do

**As a job seeker**

- Search, sort, filter, and paginate through approved openings.
- Save roles, upload a resume, and apply with an optional cover letter.
- Follow application statuses and withdraw an application while it is still under review.
- Add skills to your profile and see why a role was recommended.
- View application activity and manage resume files.

**As an employer**

- Set up a company profile and publish job openings.
- Edit, pause, or remove your listings.
- Review applicants, view their profile, download a resume, add private notes, and update the application status.
- Record an interview time and see hiring statistics.

New employer listings wait for admin approval before appearing in public search.

**As an administrator**

- Review platform accounts, job posts, applications, and reports.
- Approve or reject a listing, resolve a report, and disable or reactivate an account.

## Tech stack

| Area | Tools |
|---|---|
| Web app | React, Vite, JavaScript, Tailwind CSS, React Router, Axios |
| Interface | React Icons, Recharts |
| API | Node.js, Express |
| Data | MongoDB, Mongoose |
| Auth and uploads | JWT, bcryptjs, Multer |
| Resume text | `pdf-parse` for PDF and Mammoth for DOCX |

## How it fits together

```text
React app ── JSON API + Bearer JWT ── Express API ── Mongoose ── MongoDB
                                           │
                                           └── Private local resume files
```

The web app is under `frontend/`; the API is under `backend/`. API routes are separated by feature (auth, jobs, applications, resumes, companies, notifications, and admin). Resume downloads go through an authorization check rather than a public static-file route.

## Data model

- **User** stores account credentials, role, profile details, and skills. Passwords are bcrypt-hashed.
- **Company** stores the employer’s public company profile.
- **Job** links a listing to its company and employer and records its active and moderation status.
- **Application** links a candidate, job, and resume. A unique job/candidate index prevents duplicate applications.
- **Resume** stores file metadata and a best-effort text extraction summary. The file itself is kept outside MongoDB.
- **SavedJob** stores a candidate’s bookmarks.
- **Notification** stores in-app activity with a read timestamp.
- **JobReport** stores reports submitted against job listings.

Schemas use timestamps and indexes for identity, lookups, and duplicate prevention.

## Run it locally

You’ll need Node.js 20+ and a MongoDB instance (local MongoDB or Atlas).

From the repository root in PowerShell:

```powershell
npm install
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

Set `MONGODB_URI` and a long, unique `JWT_SECRET` in `backend\.env`. In development, Vite proxies `/api` requests to the local API at `http://127.0.0.1:5000`. If your API runs elsewhere, set `VITE_API_URL` in `frontend\.env` to its base URL.

Start the API and frontend together:

```powershell
npm run dev
```

Then open `http://localhost:5173`. Check the API at `http://localhost:5000/api/health`.

### Add demo content

With MongoDB running and `backend\.env` set:

```powershell
npm run seed
```

The seed command creates one demo account for each role and a few example roles. You can sign in with any of these accounts; they all use the same local-only password:

| Role | Email |
|---|---|
| Job seeker | `seeker@hirehub.demo` |
| Employer | `employer@hirehub.demo` |
| Admin | `admin@hirehub.demo` |

**Demo password:** `HireHubDemo123`

Change or remove these demo credentials before using any shared or deployed environment.

## Configuration

Use the example files as a starting point: [`backend/.env.example`](backend/.env.example) and [`frontend/.env.example`](frontend/.env.example).

| Variable | Used by | Description |
|---|---|---|
| `PORT` | API | API port; defaults to `5000` |
| `MONGODB_URI` | API | MongoDB connection string |
| `JWT_SECRET` | API | Secret used to sign access tokens |
| `JWT_EXPIRES_IN` | API | Token lifetime; defaults to `7d` |
| `CLIENT_URL` | API | Allowed frontend origins |
| `MAX_RESUME_SIZE_MB` | API | Upload size limit; defaults to `5` |
| `NODE_ENV` | API | In production, the password-reset response never includes the token |
| `VITE_API_URL` | Frontend | API base URL |

`.env` files, dependencies, and uploaded resume files are excluded from Git. Don’t commit real credentials or candidate documents.

## Authentication and permissions

Registration is open to job seekers and employers. Admin accounts are provisioned through the seed script for local development; don’t expose demo admin credentials publicly. Login returns a JWT that the frontend sends in the `Authorization` header. The API checks the user’s role and ownership before allowing protected actions, including resume downloads.

Password reset tokens are generated by the API. In development, the response includes the token so the flow can be tried without an email provider. In production, connect an email provider and deliver the token through a secure reset link before enabling this flow for users.

## Recommendations

The recommendation score is deliberately simple and inspectable:

```text
percentage = matched required skills / total required skills × 100
```

Skills are compared without regard to letter case. Each recommendation shows the skills that matched and the ones that did not. This is a rule-based comparison, not a trained AI model.

## API and tests

The endpoint list and access requirements are in [`docs/API.md`](docs/API.md). Build the frontend and run the current unit tests with:

```powershell
npm run build
npm test
```

The unit tests cover recommendation scoring and resume text extraction. Database-backed integration tests are not part of this version.

## A few things to know

- MongoDB must be available before starting the API or loading seeded content.
- Resume files currently live on the API server’s local disk. Use private object storage for a multi-instance deployment.
- Password reset and email notifications need an email provider; notifications currently appear in the app.
- The resume parser extracts text and common contact details on a best-effort basis. Review the original resume for accuracy.
- Before a public deployment, configure HTTPS, production secrets, rate limiting, email delivery, private file storage, and integration tests.
