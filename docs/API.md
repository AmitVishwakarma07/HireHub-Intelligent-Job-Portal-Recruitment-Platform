# HireHub API reference

Base URL: `http://localhost:5000/api`

Protected endpoints require `Authorization: Bearer <JWT>`. JSON endpoints accept and return JSON unless an upload or download is noted. Errors use `{ "message": "..." }` with standard 4xx/5xx HTTP statuses.

## Health and authentication

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/health` | Public | API health |
| POST | `/auth/register` | Public | Create seeker/employer (`name`, `email`, `password`, optional `role`) |
| POST | `/auth/login` | Public | Authenticate (`email`, `password`), returns token and user |
| GET | `/auth/me` | Signed in | Current public user |
| POST | `/auth/forgot-password` | Public | Request reset; generic response; development includes reset token |
| POST | `/auth/reset-password/:token` | Public | Set a new password (`password`) |

## Profiles, companies, and dashboards

| Method | Path | Access | Description |
|---|---|---|---|
| GET/PATCH | `/profile` | Signed in | Read/update name, phone, location, bio, skills |
| GET | `/dashboard` | Seeker/employer | Aggregate counts and chart data for the current role |
| GET | `/companies/:id` | Public | Company profile and approved open jobs |
| GET | `/companies/mine` | Employer | Read own company profile |
| PUT | `/companies/mine` | Employer | Create/update own company profile |

## Jobs and matching

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/jobs` | Public | Search and filter; query: `search`, `category`, `location`, `type`, `salaryMin`, `experience`, `sort`, `page`, `limit` |
| GET | `/jobs/:id` | Public | Approved, active job details |
| GET | `/jobs/mine` | Employer | Own job listings |
| POST | `/jobs` | Employer | Create a job; requires company profile |
| PATCH | `/jobs/:id` | Owning employer | Edit listing or active state |
| DELETE | `/jobs/:id` | Owning employer/admin | Remove a job |
| POST/DELETE | `/jobs/:id/save` | Seeker | Save/remove a bookmark |
| GET | `/jobs/saved` | Seeker | Saved jobs |
| GET | `/jobs/recommendations` | Seeker | Jobs ranked by skill match with matched/missing skills |
| GET | `/jobs/:id/application` | Signed in | Current user's application for a job, if any |
| POST | `/jobs/:id/report` | Signed in | Report a listing (`reason`, optional `details`); one report per user/job |

New employer listings enter `pending` moderation. Only `approved` and active listings appear in public browsing and recommendations.

## Applications and resumes

| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/applications/:jobId` | Seeker | Apply with owned `resumeId` and optional `coverLetter`; duplicate applications return 409 |
| GET | `/applications/mine` | Seeker | Candidate's application history |
| GET | `/applications/for-employer` | Employer | Applications to the employer's jobs; includes applicant details and employer-only notes |
| PATCH | `/applications/:id/status` | Owning employer | Set status, `internalNotes`, and/or `interviewAt` |
| PATCH | `/applications/:id/withdraw` | Applicant | Withdraw while status is Applied or Under Review |
| GET | `/resumes` | Seeker | List own resumes and extracted summary |
| POST | `/resumes` | Seeker | Multipart upload with field `resume`; PDF/DOCX, size limit controlled by `MAX_RESUME_SIZE_MB` |
| PUT | `/resumes/:id` | Owner | Replace an unused resume; resumes attached to applications cannot be replaced |
| GET | `/resumes/:id/download` | Owner, employer on an application, admin | Authorized file download |
| DELETE | `/resumes/:id` | Owner | Delete an unused resume; resumes attached to applications are retained |

Application statuses: `Applied`, `Under Review`, `Shortlisted`, `Interview Scheduled`, `Selected`, `Rejected`, and `Withdrawn`.

Resume files are stored privately under `backend/uploads/`, never exposed as a static directory. The upload endpoint extracts text from PDFs and DOCX and returns a best-effort name/email/phone/skills/education/experience summary.

## Notifications

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/notifications` | Signed in | Recent notifications and unread count |
| PATCH | `/notifications/:id/read` | Owner | Mark one notification as read |
| PATCH | `/notifications/read-all` | Signed in | Mark all current user's notifications as read |

## Administration

All `/admin/*` routes require the `admin` role.

| Method | Path | Description |
|---|---|---|
| GET | `/admin/stats` | Platform-wide counts |
| GET | `/admin/users` | Paginated/searchable users; optional `role`, `search`, `page`, `limit` |
| PATCH | `/admin/users/:id` | Enable/disable account (`isActive`) |
| GET | `/admin/jobs` | Recent jobs for moderation |
| PATCH | `/admin/jobs/:id/moderate` | Approve/reject (`status: approved|rejected`) |
| GET | `/admin/applications` | Recent platform application summary |
| GET | `/admin/reports` | Recent submitted job reports |
| PATCH | `/admin/reports/:id` | Resolve report (`status: actioned|dismissed`, optional `adminNote`) |

## Example application request

```http
POST /api/applications/65f000000000000000000001
Authorization: Bearer <JWT>
Content-Type: application/json

{
  "resumeId": "65f000000000000000000002",
  "coverLetter": "I'm excited to bring my product experience to your team."
}
```

An application can only reference a resume owned by the authenticated candidate. The database's unique `(job, applicant)` index prevents duplicate submissions even if requests race.
