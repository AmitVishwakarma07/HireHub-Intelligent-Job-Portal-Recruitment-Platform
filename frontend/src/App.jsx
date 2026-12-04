import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  FiArrowDown as ArrowDown, FiArrowRight as ArrowRight, FiBell as Bell, FiBriefcase as BriefcaseBusiness,
  FiHome as Building2, FiCheck as Check, FiChevronDown as ChevronDown, FiUser as CircleUserRound,
  FiFileText as FileText, FiFilter as Filter, FiGrid as LayoutDashboard, FiLogOut as LogOut,
  FiMapPin as MapPin, FiMoon as Moon, FiSearch as Search, FiShield as ShieldCheck, FiStar as Sparkles,
  FiSun as Sun, FiUsers as Users, FiBookmark as Bookmark, FiClock as Clock3, FiPlus as Plus,
  FiTrendingUp as TrendingUp, FiUpload as Upload, FiExternalLink as ExternalLink, FiTrash2 as Trash2,
  FiCheckCircle as CheckCircle2, FiX as X, FiEye as Eye,
} from 'react-icons/fi';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from 'recharts';
import api, { errorMessage } from './api.js';
import { useAuth } from './AuthContext.jsx';

const money = (value) => value ? `$${Number(value).toLocaleString()}` : '';
const payRange = (job) => job.salaryMin || job.salaryMax ? `${money(job.salaryMin)} – ${money(job.salaryMax)}` : 'Compensation not listed';
const initials = (value = '') => value.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
const statusClass = (status = '') => `status status-${status.toLowerCase().replaceAll(' ', '-')}`;

function useToast() {
  const [toast, setToast] = useState('');
  const notify = (message) => { setToast(message); window.setTimeout(() => setToast(''), 3200); };
  return [toast, notify];
}

function Button({ children, variant = 'primary', className = '', ...props }) {
  return <button className={`button button-${variant} ${className}`} {...props}>{children}</button>;
}

function Brand({ compact = false }) {
  return <Link to="/" className="brand"><span className="brand-mark"><BriefcaseBusiness size={18} /></span>{!compact && <span>hire<span className="brand-accent">hub</span></span>}</Link>;
}

function Topbar({ onToast }) {
  const { user, logout } = useAuth();
  const [menu, setMenu] = useState(false);
  const [dark, setDark] = useState(document.documentElement.dataset.theme === 'dark');
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    if (user) api.get('/notifications').then(({ data }) => setUnread(data.unread)).catch(() => {});
  }, [user]);
  function toggleTheme() {
    const next = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('hirehub_theme', next);
    setDark(!dark);
  }
  const dashboardPath = user?.role === 'employer' ? '/employer' : user?.role === 'admin' ? '/admin' : '/dashboard';
  return <header className="topbar"><div className="topbar-inner">
    <Brand />
    <nav className="main-nav"><Link to="/jobs">Find jobs</Link><a href="/#how-it-works">How it works</a><a href="/#companies">For employers</a></nav>
    <div className="topbar-actions">
      <button className="icon-button" aria-label="Toggle dark mode" onClick={toggleTheme}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
      {user ? <>
        <Link className="icon-button notification-link" aria-label="Notifications" to="/notifications"><Bell size={18} />{unread > 0 && <span className="notification-dot" />}</Link>
        <button className="avatar-button" onClick={() => setMenu(!menu)}><span className="avatar">{initials(user.name)}</span><span className="avatar-name">{user.name.split(' ')[0]}</span><ChevronDown size={15} /></button>
        {menu && <div className="account-menu">
          <Link to={dashboardPath} onClick={() => setMenu(false)}><LayoutDashboard size={16} /> Dashboard</Link>
          <Link to="/profile" onClick={() => setMenu(false)}><CircleUserRound size={16} /> My profile</Link>
          <button onClick={() => { logout(); setMenu(false); onToast('You have been signed out.'); }}><LogOut size={16} /> Sign out</button>
        </div>}
      </> : <><Link className="login-link" to="/login">Log in</Link><Link className="button button-primary topbar-cta" to="/register">Get started <ArrowRight size={16} /></Link></>}
    </div>
  </div></header>;
}

function Footer() {
  return <footer className="footer"><div className="container footer-inner"><Brand /><p>Making meaningful work more accessible.</p><span>© {new Date().getFullYear()} HireHub</span></div></footer>;
}

function Shell({ children, onToast }) {
  return <><Topbar onToast={onToast} /><main>{children}</main><Footer /></>;
}

function JobCard({ job, onSave, saved }) {
  return <article className="job-card">
    <div className="job-card-top"><div className="company-avatar">{initials(job.company?.name || 'HH')}</div>
      <button className={`icon-button save-button ${saved ? 'saved' : ''}`} aria-label={saved ? 'Remove saved job' : 'Save job'} onClick={() => onSave?.(job)}><Bookmark size={18} fill={saved ? 'currentColor' : 'none'} /></button>
    </div>
    <div className="job-company">{job.company?.name || 'Growing company'} <span className="verified"><Check size={11} /></span><span className="job-posted">{new Date(job.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span></div>
    <Link className="job-title" to={`/jobs/${job._id}`}>{job.title}</Link>
    <div className="job-tags"><span><MapPin size={14} />{job.location}</span><span><BriefcaseBusiness size={14} />{job.employmentType}</span></div>
    <p className="job-description">{job.description}</p>
    <div className="job-card-bottom"><div><strong>{payRange(job)}</strong><small> annual salary</small></div><Link className="arrow-link" to={`/jobs/${job._id}`} aria-label={`View ${job.title}`}><ArrowRight size={18} /></Link></div>
  </article>;
}

function Home() {
  const [jobs, setJobs] = useState([]);
  const [search, setSearch] = useState('');
  const [location, setLocation] = useState('');
  useEffect(() => { api.get('/jobs?limit=3').then(({ data }) => setJobs(data.jobs)).catch(() => {}); }, []);
  function submit(event) {
    event.preventDefault();
    const query = new URLSearchParams();
    if (search) query.set('search', search);
    if (location) query.set('location', location);
    window.location.href = `/jobs?${query.toString()}`;
  }
  return <div className="home-page">
    <section className="hero"><div className="hero-orb hero-orb-one" /><div className="hero-orb hero-orb-two" />
      <div className="container hero-content"><div className="eyebrow"><Sparkles size={14} /> YOUR NEXT CHAPTER STARTS HERE</div>
        <h1>Find work that<br /><span>moves you forward.</span></h1>
        <p className="hero-copy">Good work changes everything. Discover opportunities that match your skills, values, and the life you want to build.</p>
        <form className="search-panel" onSubmit={submit}><label><Search size={19} /><input placeholder="Job title, skill, or company" value={search} onChange={(e) => setSearch(e.target.value)} /></label><i />
          <label><MapPin size={19} /><input placeholder="City or remote" value={location} onChange={(e) => setLocation(e.target.value)} /></label><Button type="submit">Search jobs <ArrowRight size={16} /></Button>
        </form>
        <div className="popular-search"><span>Popular:</span>{['Product design', 'Engineering', 'Remote'].map((term) => <Link key={term} to={`/jobs?search=${encodeURIComponent(term)}`}>{term}</Link>)}</div>
      </div>
      <div className="hero-stats container"><div><strong>Find</strong><small>roles that fit your skills</small></div><div><strong>Explore</strong><small>clear, thoughtful listings</small></div><div><strong>Connect</strong><small>with teams doing good work</small></div><div className="hero-note"><span className="live-dot" /> Your next move starts here</div></div>
    </section>
    <section className="section container"><div className="section-heading"><div><div className="eyebrow">HANDPICKED FOR YOU</div><h2>Opportunities worth a look</h2><p>Thoughtful teams are looking for people like you.</p></div><Link className="text-link" to="/jobs">Explore all jobs <ArrowRight size={16} /></Link></div>
      <div className="job-grid">{jobs.map((job) => <JobCard key={job._id} job={job} />)}</div>
      {!jobs.length && <div className="empty-state"><BriefcaseBusiness /><h3>New opportunities are on the way</h3><p>Check back soon or explore all open roles.</p><Link className="button button-secondary" to="/jobs">Browse jobs</Link></div>}
    </section>
    <section className="how-section" id="how-it-works"><div className="container"><div className="section-heading center-heading"><div><div className="eyebrow">A BETTER WAY TO FIND YOUR FIT</div><h2>Your next move, made simpler</h2></div></div>
      <div className="steps-grid">{[['01', 'Show us what you do', 'Create a profile that brings your skills, experience, and goals together.'], ['02', 'Find your kind of work', 'Explore roles picked for your strengths, with clear details and no guesswork.'], ['03', 'Make your next move', 'Apply in minutes and keep every conversation and update in one place.']].map(([n, title, copy]) => <div className="step-card" key={n}><span className="step-number">{n}</span><h3>{title}</h3><p>{copy}</p><ArrowDown size={19} /></div>)}</div>
    </div></section>
    <section className="cta-section container" id="companies"><div><div className="eyebrow">BUILD YOUR TEAM WITH INTENTION</div><h2>Great people are out there.<br />Let's help you find them.</h2><p>Post a role, meet thoughtful candidates, and keep hiring moving.</p></div><Link className="button button-white" to="/register?role=employer">I'm hiring <ArrowRight size={17} /></Link></section>
  </div>;
}

function JobsPage() {
  const [params, setParams] = useSearchParams();
  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);
  const [toast, notify] = useToast();
  const [savedIds, setSavedIds] = useState(new Set());
  const [form, setForm] = useState({
    search: params.get('search') || '',
    location: params.get('location') || '',
    category: params.get('category') || '',
    type: params.get('type') || '',
    salaryMin: params.get('salaryMin') || '',
    experience: params.get('experience') || '',
    sort: params.get('sort') || 'newest',
  });
  const { user } = useAuth();
  const query = params.toString();
  useEffect(() => {
    setLoading(true);
    api.get(`/jobs?${query}`).then(({ data }) => { setJobs(data.jobs); setPagination(data.pagination); })
      .catch((error) => notify(errorMessage(error))).finally(() => setLoading(false));
  }, [query]);
  useEffect(() => {
    if (user?.role === 'seeker') api.get('/jobs/saved').then(({ data }) => setSavedIds(new Set(data.jobs.map((job) => job._id)))).catch(() => {});
  }, [user]);
  function searchJobs(event) {
    event.preventDefault();
    const next = new URLSearchParams();
    Object.entries(form).forEach(([key, value]) => { if (value) next.set(key, value); });
    setParams(next);
  }
  async function saveJob(job) {
    if (!user) return notify('Sign in to save jobs.');
    try {
      if (savedIds.has(job._id)) {
        await api.delete(`/jobs/${job._id}/save`);
        setSavedIds((current) => new Set([...current].filter((id) => id !== job._id)));
      } else {
        await api.post(`/jobs/${job._id}/save`);
        setSavedIds((current) => new Set([...current, job._id]));
      }
    } catch (error) { notify(errorMessage(error)); }
  }
  return <section className="container page-section"><div className="page-heading"><div><div className="eyebrow">THE RIGHT ROLE IS OUT THERE</div><h1>Find your next opportunity</h1><p>Explore roles from teams doing work that matters.</p></div><span className="result-count">{pagination.total || 0} open roles</span></div>
    <form className="filter-bar" onSubmit={searchJobs}><label><Search size={17} /><input placeholder="Title, skill, company" value={form.search} onChange={(e) => setForm({ ...form, search: e.target.value })} /></label><label><MapPin size={17} /><input placeholder="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></label>
      <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}><option value="">All categories</option>{['Engineering', 'Design', 'Marketing', 'Human Resources', 'Finance', 'Sales'].map((item) => <option key={item}>{item}</option>)}</select>
      <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="">All job types</option>{['Full-time', 'Part-time', 'Internship', 'Remote', 'Contract'].map((item) => <option key={item}>{item}</option>)}</select>
      <label className="salary-filter"><span>$</span><input aria-label="Minimum salary" type="number" min="0" placeholder="Min. salary" value={form.salaryMin} onChange={(e) => setForm({ ...form, salaryMin: e.target.value })} /></label>
      <label className="experience-filter"><BriefcaseBusiness size={16} /><input aria-label="Experience level" placeholder="Experience" value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} /></label>
      <Button type="submit"><Filter size={16} /> Filter</Button>
    </form>
    <div className="listing-toolbar"><span>{loading ? 'Finding your matches…' : `Showing ${jobs.length} of ${pagination.total || 0} opportunities`}</span><label>Sort by <select value={form.sort} onChange={(e) => { setForm({ ...form, sort: e.target.value }); const next = new URLSearchParams(params); next.set('sort', e.target.value); setParams(next); }}><option value="newest">Most recent</option><option value="salary">Salary</option></select></label></div>
    {loading ? <div className="job-grid">{[1, 2, 3].map((id) => <div className="skeleton job-card" key={id} />)}</div> : jobs.length ?
      <div className="job-grid">{jobs.map((job) => <JobCard key={job._id} job={job} saved={savedIds.has(job._id)} onSave={saveJob} />)}</div> :
      <div className="empty-state">
        <Search />
        <h3>No roles match just yet</h3>
        <p>Try a different title, location, or filter.</p>
        <Button variant="secondary" onClick={() => { setForm({ search: '', location: '', category: '', type: '', salaryMin: '', experience: '', sort: 'newest' }); setParams({}); }}>Clear filters</Button>
      </div>}
    {pagination.pages > 1 && <div className="pagination"><Button variant="secondary" disabled={pagination.page <= 1} onClick={() => { const next = new URLSearchParams(params); next.set('page', pagination.page - 1); setParams(next); }}>Previous</Button><span>Page {pagination.page} of {pagination.pages}</span><Button variant="secondary" disabled={pagination.page >= pagination.pages} onClick={() => { const next = new URLSearchParams(params); next.set('page', pagination.page + 1); setParams(next); }}>Next</Button></div>}
    {toast && <Toast message={toast} />}
  </section>;
}

function JobDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [job, setJob] = useState(null);
  const [resumes, setResumes] = useState([]);
  const [selectedResume, setSelectedResume] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [application, setApplication] = useState(null);
  const [saved, setSaved] = useState(false);
  const [toast, notify] = useToast();
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('Misleading listing');
  const [reportDetails, setReportDetails] = useState('');
  useEffect(() => {
    api.get(`/jobs/${id}`).then(({ data }) => setJob(data.job)).catch((error) => notify(errorMessage(error)));
    if (user?.role === 'seeker') {
      api.get(`/jobs/${id}/application`).then(({ data }) => setApplication(data.application));
      api.get('/jobs/saved').then(({ data }) => setSaved(data.jobs.some((item) => item._id === id))).catch(() => {});
    }
  }, [id, user]);
  async function apply() {
    try {
      await api.post(`/applications/${id}`, { resumeId: selectedResume, coverLetter });
      setApplication({ status: 'Applied' });
      notify('Application submitted — good luck!');
    } catch (error) { notify(errorMessage(error)); }
  }
  async function reportJob() {
    try {
      await api.post(`/jobs/${id}/report`, { reason: reportReason, details: reportDetails });
      setShowReport(false);
      notify('Thanks — our team will review this listing.');
    } catch (error) { notify(errorMessage(error)); }
  }
  if (!job) return <div className="container page-section"><div className="skeleton detail-skeleton" /></div>;
  return <section className="container page-section detail-layout"><div><Link className="back-link" to="/jobs">← Back to jobs</Link>
    <div className="detail-header"><div className="company-avatar large">{initials(job.company?.name)}</div><div>        <Link className="job-company" to={job.company?._id ? `/companies/${job.company._id}` : '/jobs'}>{job.company?.name} <span className="verified"><Check size={11} /></span></Link><h1>{job.title}</h1><div className="job-tags"><span><MapPin size={15} />{job.location}</span><span><BriefcaseBusiness size={15} />{job.employmentType}</span><span><Clock3 size={15} />Posted {new Date(job.createdAt).toLocaleDateString()}</span></div></div></div>
    <div className="detail-content"><h2>About the role</h2><p className="preserve-lines">{job.description}</p>
      {job.responsibilities?.length > 0 && <><h2>What you'll do</h2><ul>{job.responsibilities.map((item) => <li key={item}>{item}</li>)}</ul></>}
      {job.qualifications?.length > 0 && <><h2>What you'll bring</h2><ul>{job.qualifications.map((item) => <li key={item}>{item}</li>)}</ul></>}
      <h2>Skills you'll use</h2><div className="skill-list">{job.skills?.map((skill) => <span className="skill-chip" key={skill}>{skill}</span>)}</div>
    </div>
  </div><aside className="apply-card"><div className="eyebrow">THE DETAILS</div><div className="salary-large">{payRange(job)}</div><p className="muted">Salary range</p><div className="apply-fact"><span>Experience</span><strong>{job.experience || 'Not specified'}</strong></div><div className="apply-fact"><span>Open positions</span><strong>{job.openings || 1}</strong></div><div className="apply-fact"><span>Applications close</span><strong>{job.deadline ? new Date(job.deadline).toLocaleDateString() : 'Open until filled'}</strong></div>
    {user?.role === 'seeker' ? application ? <div className="already-applied"><CheckCircle2 size={18} /> Applied · {application.status}</div> :
      <><label className="field-label">Select your resume</label><select className="input-control" value={selectedResume} onChange={(e) => setSelectedResume(e.target.value)} onFocus={() => api.get('/resumes').then(({ data }) => setResumes(data.resumes))}><option value="">Choose a resume…</option>{resumes.map((resume) => <option key={resume._id} value={resume._id}>{resume.originalName}</option>)}</select>
        {resumes.length === 0 && <Link className="resume-upload-link" to="/resumes">Upload a resume first <ArrowRight size={14} /></Link>}
        <label className="field-label">Cover letter <small>Optional</small></label><textarea className="input-control" rows="4" placeholder="Tell them what makes you a great fit…" value={coverLetter} onChange={(e) => setCoverLetter(e.target.value)} />
        <Button className="full-button" disabled={!selectedResume} onClick={apply}>Apply for this role <ArrowRight size={16} /></Button></> :
      <Link className="button button-primary full-button" to={user ? '/dashboard' : `/login?next=/jobs/${id}`}>Sign in to apply <ArrowRight size={16} /></Link>}
    {user?.role === 'seeker' && <Button variant="secondary" className="full-button save-detail" onClick={async () => { try { saved ? await api.delete(`/jobs/${id}/save`) : await api.post(`/jobs/${id}/save`); setSaved(!saved); } catch (error) { notify(errorMessage(error)); } }}><Bookmark size={16} fill={saved ? 'currentColor' : 'none'} />{saved ? 'Saved for later' : 'Save this job'}</Button>}
    <p className="privacy-note"><ShieldCheck size={15} /> Your profile and documents stay private.</p>
    {user && <div className="report-box"><button className="table-action danger-text" onClick={() => setShowReport(!showReport)}>Report this listing</button>{showReport && <div><label className="field-label">What should we review?</label><select className="input-control" value={reportReason} onChange={(e) => setReportReason(e.target.value)}>{['Misleading listing', 'Inappropriate content', 'Scam or suspicious activity', 'Expired or incorrect details', 'Other'].map((reason) => <option key={reason}>{reason}</option>)}</select><textarea className="input-control report-textarea" rows="3" maxLength="2000" placeholder="Add context (optional)" value={reportDetails} onChange={(e) => setReportDetails(e.target.value)} /><Button className="full-button" onClick={reportJob}>Send report</Button></div>}</div>}
  </aside>{toast && <Toast message={toast} />}</section>;
}

function AuthPage({ mode }) {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: params.get('role') || 'seeker' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const user = mode === 'login' ? await login(form) : await register(form);
      navigate(user.role === 'employer' ? '/employer' : user.role === 'admin' ? '/admin' : '/dashboard');
    } catch (failure) { setError(errorMessage(failure)); } finally { setBusy(false); }
  }
  return <section className="auth-page"><div className="auth-art"><Brand /><div><span className="auth-quote-mark">“</span><h2>The right opportunity can change everything.</h2><p>Make your next move with confidence.</p></div><span className="auth-art-footer">A more human way to find meaningful work.</span></div>
    <div className="auth-form-wrap"><div className="auth-form"><Link className="mobile-auth-brand" to="/"><Brand /></Link><div className="eyebrow">{mode === 'login' ? 'WELCOME BACK' : 'YOUR NEXT CHAPTER'}</div><h1>{mode === 'login' ? 'Sign in to HireHub' : 'Create your account'}</h1><p>{mode === 'login' ? 'Pick up right where your career is going.' : 'Join a community building work that matters.'}</p>
      <form onSubmit={submit}>{mode === 'register' && <><label className="field-label">I’m here to</label><div className="role-picker"><button type="button" className={form.role === 'seeker' ? 'selected' : ''} onClick={() => setForm({ ...form, role: 'seeker' })}><CircleUserRound size={17} /> Find a job</button><button type="button" className={form.role === 'employer' ? 'selected' : ''} onClick={() => setForm({ ...form, role: 'employer' })}><Building2 size={17} /> Hire talent</button></div><label className="field-label">Full name</label><input className="input-control" required autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" /></>}
        <label className="field-label">Email address</label><input className="input-control" required type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" />
        <label className="field-label">Password</label><input className="input-control" required minLength="8" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="At least 8 characters" />
        {mode === 'login' && <Link className="forgot-link" to="/forgot-password">Forgot password?</Link>}
        {error && <div className="error-message">{error}</div>}<Button type="submit" className="full-button" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'} <ArrowRight size={16} /></Button>
      </form><div className="auth-switch">{mode === 'login' ? <>New to HireHub? <Link to="/register">Create an account</Link></> : <>Already have an account? <Link to="/login">Sign in</Link></>}</div><p className="auth-terms">By continuing, you agree to our Terms of Service and Privacy Policy.</p>
    </div></div>
  </section>;
}

function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [resetToken, setResetToken] = useState('');
  async function request(event) {
    event.preventDefault(); setError('');
    try { const { data } = await api.post('/auth/forgot-password', { email }); setMessage(data.message); setResetToken(data.resetToken || ''); }
    catch (failure) { setError(errorMessage(failure)); }
  }
  async function reset(event) {
    event.preventDefault(); setError('');
    try { const { data } = await api.post(`/auth/reset-password/${token}`, { password }); setMessage(data.message); }
    catch (failure) { setError(errorMessage(failure)); }
  }
  return <section className="container narrow-page"><div className="auth-form standalone"><div className="eyebrow">ACCOUNT RECOVERY</div><h1>Reset your password</h1><p>We'll help you get back to your account.</p>
    <form onSubmit={request}><label className="field-label">Email address</label><input className="input-control" required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /><Button className="full-button">Request reset link</Button></form>
    {message && <div className="success-message">{message}</div>}{resetToken && <div className="dev-token">Development reset token: <code>{resetToken}</code></div>}
    <form onSubmit={reset}><label className="field-label">Reset token</label><input className="input-control" required value={token} onChange={(e) => setToken(e.target.value)} placeholder="Paste your reset token" /><label className="field-label">New password</label><input className="input-control" required minLength="8" type="password" value={password} onChange={(e) => setPassword(e.target.value)} /><Button variant="secondary" className="full-button">Set new password</Button></form>
    {error && <div className="error-message">{error}</div>}<Link className="text-link" to="/login">Back to sign in</Link></div></section>;
}

function Protected({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-screen"><span className="spinner" /> Loading your workspace…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={user.role === 'employer' ? '/employer' : user.role === 'admin' ? '/admin' : '/dashboard'} replace />;
  return children;
}

const seekerLinks = [['/dashboard', 'Overview', LayoutDashboard], ['/applications', 'My applications', FileText], ['/saved', 'Saved jobs', Bookmark], ['/recommendations', 'For you', Sparkles], ['/profile', 'My profile', CircleUserRound], ['/resumes', 'My resumes', FileText]];
const employerLinks = [['/employer', 'Overview', LayoutDashboard], ['/employer/jobs', 'Manage jobs', BriefcaseBusiness], ['/employer/jobs/new', 'Post a job', Plus], ['/employer/applicants', 'Applicants', Users], ['/company/profile', 'Company profile', Building2]];
const adminLinks = [['/admin', 'Overview', LayoutDashboard], ['/admin/users', 'People', Users], ['/admin/jobs', 'Job moderation', ShieldCheck], ['/admin/reports', 'Job reports', ShieldCheck], ['/admin/applications', 'Applications', FileText]];

function DashboardLayout({ children, title, subtitle, links }) {
  const { user } = useAuth();
  const active = window.location.pathname;
  return <div className="dashboard-wrap"><aside className="dashboard-sidebar"><div className="workspace-label">WORKSPACE</div>
    {links.map(([href, label, Icon]) => <Link key={href} className={`sidebar-link ${active === href ? 'active' : ''}`} to={href}><Icon size={17} />{label}{label === 'Applicants' && <span className="sidebar-count">›</span>}</Link>)}
    <div className="sidebar-bottom"><div className="workspace-label">SIGNED IN AS</div><div className="sidebar-user"><span className="avatar">{initials(user?.name)}</span><div><strong>{user?.name}</strong><small>{user?.role}</small></div></div><Link to="/jobs" className="sidebar-browse"><Search size={16} /> Browse all jobs</Link></div>
  </aside><section className="dashboard-content"><div className="dashboard-title"><div><div className="eyebrow">YOUR HIREHUB</div><h1>{title}</h1><p>{subtitle}</p></div></div>{children}</section></div>;
}

function StatCard({ label, value, icon: Icon, tone = 'lavender', note }) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={19} /></div><div><span>{label}</span><strong>{value ?? '—'}</strong>{note && <small>{note}</small>}</div></div>;
}

function Dashboard({ role }) {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [toast, notify] = useToast();
  useEffect(() => {
    api.get('/dashboard').then(({ data: result }) => setData(result)).catch((error) => notify(errorMessage(error)));
    if (role === 'seeker') api.get('/jobs/recommendations').then(({ data: result }) => setRecommendations(result.recommendations.slice(0, 3))).catch(() => {});
  }, [role]);
  const links = role === 'employer' ? employerLinks : seekerLinks;
  const title = role === 'employer' ? `Good ${new Date().getHours() < 12 ? 'morning' : 'afternoon'}, ${user.name.split(' ')[0]}` : `Welcome back, ${user.name.split(' ')[0]}`;
  return <DashboardLayout title={title} subtitle={role === 'employer' ? 'Here’s what’s happening with your hiring.' : 'A little progress adds up. Here’s where you stand.'} links={links}>
    {data ? <>
      <div className="stats-grid">{role === 'employer' ? <>
        <StatCard label="Active job posts" value={data.stats.jobs} icon={BriefcaseBusiness} /><StatCard label="Total applicants" value={data.stats.applicants} icon={Users} tone="mint" /><StatCard label="Shortlisted" value={data.stats.shortlisted} icon={CheckCircle2} tone="peach" />
      </> : <>
        <StatCard label="Applications sent" value={data.stats.applications} icon={FileText} /><StatCard label="In progress" value={data.stats.pending} icon={Clock3} tone="mint" /><StatCard label="Shortlisted" value={data.stats.shortlisted} icon={CheckCircle2} tone="peach" /><StatCard label="Saved roles" value={data.stats.savedJobs} icon={Bookmark} tone="blue" />
      </>}</div>
      <div className="dashboard-grid"><div className="panel chart-panel"><div className="panel-header"><div><h3>{role === 'employer' ? 'Candidate pipeline' : 'Your application activity'}</h3><p>{role === 'employer' ? 'Candidates across each stage' : 'Applications by status'}</p></div><span className="panel-icon"><TrendingUp size={17} /></span></div>
        <ResponsiveContainer width="100%" height={240}><BarChart data={data.statuses || []} margin={{ top: 16, right: 4, left: -20, bottom: 4 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--line)" /><XAxis dataKey="status" tick={{ fontSize: 11, fill: 'var(--muted)' }} axisLine={false} tickLine={false} /><YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--muted)' }} axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="total" fill="#7464de" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer>
      </div><div className="panel next-step-panel"><div className="panel-header"><div><h3>{role === 'employer' ? 'Keep hiring moving' : 'One good next step'}</h3><p>Make your HireHub time count.</p></div><Sparkles size={18} /></div>
        {role === 'employer' ? <><div className="next-step-art"><Users size={26} /><span>Build your shortlist</span></div><p>Review new applications and find the people who could make a difference.</p><Link className="button button-primary full-button" to="/employer/applicants">Review applicants <ArrowRight size={16} /></Link></> :
          <><div className="next-step-art"><FileText size={26} /><span>Keep your profile fresh</span></div><p>Add your skills and a recent resume to get recommendations that feel like you.</p><Link className="button button-primary full-button" to="/profile">Update my profile <ArrowRight size={16} /></Link></>}
      </div></div>
      {role === 'seeker' && <section className="recommend-section"><div className="section-heading"><div><h2>Roles picked for you</h2><p>Matched to the skills on your profile.</p></div><Link className="text-link" to="/recommendations">See all <ArrowRight size={15} /></Link></div>
        <div className="job-grid">{recommendations.map(({ job, match }) => <div className="match-wrap" key={job._id}><span className="match-badge"><Sparkles size={12} /> {match.percentage}% match</span><JobCard job={job} /></div>)}</div>
      </section>}
    </> : <DashboardSkeleton />}
    {toast && <Toast message={toast} />}
  </DashboardLayout>;
}

function DashboardSkeleton() { return <div className="stats-grid">{[1, 2, 3, 4].map((n) => <div className="skeleton stat-card" key={n} />)}</div>; }

function ApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [toast, notify] = useToast();
  const load = () => api.get('/applications/mine').then(({ data }) => setApplications(data.applications)).catch((error) => notify(errorMessage(error)));
  useEffect(() => { load(); }, []);
  async function withdraw(item) {
    if (!window.confirm('Withdraw this application?')) return;
    try { await api.patch(`/applications/${item._id}/withdraw`); notify('Application withdrawn.'); load(); } catch (error) { notify(errorMessage(error)); }
  }
  return <DashboardLayout title="My applications" subtitle="Every opportunity you’ve put your name forward for." links={seekerLinks}>
    {applications.length ? <div className="table-card"><table><thead><tr><th>ROLE</th><th>APPLIED</th><th>STATUS</th><th>RESUME</th><th /></tr></thead><tbody>{applications.map((item) => <tr key={item._id}><td><Link className="table-job-title" to={`/jobs/${item.job?._id}`}>{item.job?.title || 'Job removed'}</Link><small>{item.job?.company?.name}</small></td><td>{new Date(item.createdAt).toLocaleDateString()}</td><td><span className={statusClass(item.status)}>{item.status}</span></td><td>{item.resume?.originalName}</td><td>{['Applied', 'Under Review'].includes(item.status) && <button className="table-action danger-text" onClick={() => withdraw(item)}>Withdraw</button>}</td></tr>)}</tbody></table></div> : <EmptyDashboard icon={FileText} title="Your next opportunity starts here" copy="When you apply to a role, it will show up here." action="Explore open jobs" to="/jobs" />}{toast && <Toast message={toast} />}
  </DashboardLayout>;
}

function SavedPage() {
  const [jobs, setJobs] = useState([]);
  const [toast, notify] = useToast();
  const load = () => api.get('/jobs/saved').then(({ data }) => setJobs(data.jobs)).catch((error) => notify(errorMessage(error)));
  useEffect(() => { load(); }, []);
  async function remove(job) { try { await api.delete(`/jobs/${job._id}/save`); setJobs((items) => items.filter((item) => item._id !== job._id)); } catch (error) { notify(errorMessage(error)); } }
  return <DashboardLayout title="Saved jobs" subtitle="A shortlist of roles you want to come back to." links={seekerLinks}>
    {jobs.length ? <div className="job-grid">{jobs.map((job) => <JobCard key={job._id} job={job} saved onSave={remove} />)}</div> : <EmptyDashboard icon={Bookmark} title="Keep the good ones close" copy="Save a role that catches your eye and find it here later." action="Browse jobs" to="/jobs" />}{toast && <Toast message={toast} />}
  </DashboardLayout>;
}

function RecommendationsPage() {
  const [items, setItems] = useState([]);
  const [toast, notify] = useToast();
  useEffect(() => { api.get('/jobs/recommendations').then(({ data }) => setItems(data.recommendations)).catch((error) => notify(errorMessage(error))); }, []);
  return <DashboardLayout title="Picked for you" subtitle="A transparent match score based on the skills in your profile." links={seekerLinks}>
    <div className="recommendation-list">{items.map(({ job, match }) => <article className="recommendation-row" key={job._id}><div className="recommend-score">{match.percentage}<small>% match</small></div><div className="recommend-main"><Link to={`/jobs/${job._id}`} className="table-job-title">{job.title}</Link><small>{job.company?.name} · {job.location}</small><div className="skill-list">{match.matchedSkills.map((skill) => <span className="skill-chip matched" key={skill}><Check size={12} />{skill}</span>)}{match.missingSkills.map((skill) => <span className="skill-chip missing" key={skill}>Learn: {skill}</span>)}</div></div><Link className="button button-secondary" to={`/jobs/${job._id}`}>View role</Link></article>)}</div>
    {!items.length && <EmptyDashboard icon={Sparkles} title="Add skills to your profile" copy="We’ll compare your skills with open jobs to find relevant opportunities." action="Update skills" to="/profile" />}{toast && <Toast message={toast} />}
  </DashboardLayout>;
}

function ProfilePage() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ name: user.name || '', phone: user.phone || '', location: user.location || '', bio: user.bio || '', skills: (user.skills || []).join(', ') });
  const [toast, notify] = useToast();
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault(); setError('');
    try { const { data } = await api.patch('/profile', { ...form, skills: form.skills.split(',').map((skill) => skill.trim()).filter(Boolean) }); setUser(data.user); notify('Profile saved.'); }
    catch (failure) { setError(errorMessage(failure)); }
  }
  return <DashboardLayout title="Your profile" subtitle="Help teams understand what makes you a great fit." links={user.role === 'employer' ? employerLinks : seekerLinks}>
    <form className="panel form-panel" onSubmit={submit}><div className="profile-avatar-row"><span className="avatar profile-avatar">{initials(user.name)}</span><div><strong>{user.name}</strong><small>{user.email}</small></div></div><div className="form-grid">
      <Field label="Full name"><input className="input-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field><Field label="Phone"><input className="input-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+1 (555) 000-0000" /></Field>
      <Field label="Location"><input className="input-control" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="City, country or remote" /></Field>{user.role === 'seeker' && <Field label="Skills" hint="Separate skills with commas"><input className="input-control" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder="React, Product design, ..." /></Field>}
      <Field label="About you" className="full-field"><textarea className="input-control" rows="5" maxLength="2000" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="A short introduction about your experience and what you're looking for…" /></Field>
    </div>{error && <div className="error-message">{error}</div>}<div className="form-footer"><span>Your information is only shared when you apply.</span><Button type="submit">Save changes <Check size={16} /></Button></div></form>{toast && <Toast message={toast} />}
  </DashboardLayout>;
}

function Field({ label, hint, className = '', children }) { return <label className={`field ${className}`}><span className="field-label">{label}{hint && <small>{hint}</small>}</span>{children}</label>; }

function ResumePage() {
  const [resumes, setResumes] = useState([]);
  const [preview, setPreview] = useState(null);
  const [toast, notify] = useToast();
  const [busy, setBusy] = useState(false);
  const load = () => api.get('/resumes').then(({ data }) => setResumes(data.resumes)).catch((error) => notify(errorMessage(error)));
  useEffect(() => { load(); }, []);
  async function upload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const formData = new FormData(); formData.append('resume', file); setBusy(true);
    try { await api.post('/resumes', formData); notify('Resume uploaded and text extracted.'); load(); }
    catch (error) { notify(errorMessage(error)); } finally { setBusy(false); event.target.value = ''; }
  }
  async function replace(resume, event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const formData = new FormData(); formData.append('resume', file); setBusy(true);
    try { await api.put(`/resumes/${resume._id}`, formData); notify('Resume replaced and text extracted.'); load(); }
    catch (error) { notify(errorMessage(error)); } finally { setBusy(false); event.target.value = ''; }
  }
  async function remove(resume) {
    if (!window.confirm(`Delete ${resume.originalName}?`)) return;
    try { await api.delete(`/resumes/${resume._id}`); setResumes((items) => items.filter((item) => item._id !== resume._id)); notify('Resume removed.'); }
    catch (error) { notify(errorMessage(error)); }
  }
  async function download(resume) {
    try { const result = await api.get(`/resumes/${resume._id}/download`, { responseType: 'blob' }); const url = URL.createObjectURL(result.data); const link = document.createElement('a'); link.href = url; link.download = resume.originalName; link.click(); URL.revokeObjectURL(url); }
    catch (error) { notify(errorMessage(error)); }
  }
  return <DashboardLayout title="Your resumes" subtitle="Upload and manage the documents you use to apply." links={seekerLinks}>
    <div className="panel upload-panel"><div className="upload-icon"><Upload size={23} /></div><div><h3>Add a resume</h3><p>PDF or DOCX · up to 5 MB. Your resume is only visible to employers when you apply.</p></div><label className="button button-secondary upload-button">{busy ? 'Uploading…' : 'Choose file'}<input type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={upload} disabled={busy} /></label></div>
    <div className="resume-list">{resumes.map((resume) => <div className="resume-item panel" key={resume._id}><div className="resume-file-icon"><FileText size={20} /></div><div className="resume-meta"><strong>{resume.originalName}</strong><small>{(resume.size / 1024).toFixed(0)} KB · Added {new Date(resume.createdAt).toLocaleDateString()}</small></div><label className="button button-secondary button-small replace-file">Replace<input type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(event) => replace(resume, event)} disabled={busy} /></label><button className="icon-button" aria-label="Preview extracted resume details" onClick={() => setPreview(resume)}><Eye size={17} /></button><button className="icon-button" aria-label="Download resume" onClick={() => download(resume)}><ExternalLink size={17} /></button><button className="icon-button danger-icon" aria-label="Delete resume" onClick={() => remove(resume)}><Trash2 size={17} /></button></div>)}</div>
    {!resumes.length && <EmptyDashboard icon={FileText} title="No resumes uploaded yet" copy="Add a PDF or DOCX resume to apply for jobs." />}
    {preview && <div className="modal-backdrop" onClick={() => setPreview(null)}><section className="candidate-modal panel" onClick={(event) => event.stopPropagation()}><button className="icon-button modal-close" aria-label="Close resume preview" onClick={() => setPreview(null)}><X size={18} /></button><div className="eyebrow">RESUME SNAPSHOT</div><h2>{preview.originalName}</h2><p>Information detected from the document. Please check the source file for accuracy.</p><div className="resume-preview-grid">{[['Name', preview.extractedInfo?.name], ['Email', preview.extractedInfo?.email], ['Phone', preview.extractedInfo?.phone], ['Education', preview.extractedInfo?.education], ['Experience', preview.extractedInfo?.experience]].map(([label, value]) => <div key={label}><small>{label}</small><span>{value || 'Not detected'}</span></div>)}</div><h3>Skills detected</h3><div className="skill-list">{(preview.extractedInfo?.skills || []).map((skill) => <span className="skill-chip" key={skill}>{skill}</span>)}{!preview.extractedInfo?.skills?.length && <span className="muted">No recognized skills detected.</span>}</div><Button className="full-button" onClick={() => download(preview)}>Download original file <ExternalLink size={15} /></Button></section></div>}
    {toast && <Toast message={toast} />}
  </DashboardLayout>;
}

function CompanyProfile() {
  const [company, setCompany] = useState({ name: '', website: '', industry: '', size: '', location: '', description: '' });
  const [toast, notify] = useToast();
  const [error, setError] = useState('');
  useEffect(() => { api.get('/companies/mine').then(({ data }) => { if (data.company) setCompany(data.company); }).catch((failure) => setError(errorMessage(failure))); }, []);
  async function submit(event) {
    event.preventDefault(); setError('');
    try { const { data } = await api.put('/companies/mine', company); setCompany(data.company); notify('Company profile saved.'); }
    catch (failure) { setError(errorMessage(failure)); }
  }
  return <DashboardLayout title="Company profile" subtitle="Introduce your team to the people you want to work with." links={employerLinks}>
    <form className="panel form-panel" onSubmit={submit}><div className="form-grid">
      <Field label="Company name"><input className="input-control" required value={company.name} onChange={(e) => setCompany({ ...company, name: e.target.value })} placeholder="Your company" /></Field><Field label="Website"><input className="input-control" type="url" value={company.website || ''} onChange={(e) => setCompany({ ...company, website: e.target.value })} placeholder="https://example.com" /></Field>
      <Field label="Industry"><input className="input-control" value={company.industry || ''} onChange={(e) => setCompany({ ...company, industry: e.target.value })} /></Field><Field label="Company size"><select className="input-control" value={company.size || ''} onChange={(e) => setCompany({ ...company, size: e.target.value })}><option value="">Select size</option>{['1–10 employees', '11–50 employees', '51–200 employees', '201–500 employees', '501+ employees'].map((size) => <option key={size}>{size}</option>)}</select></Field>
      <Field label="Location"><input className="input-control" value={company.location || ''} onChange={(e) => setCompany({ ...company, location: e.target.value })} /></Field><Field label="About your company" className="full-field"><textarea className="input-control" rows="5" maxLength="3000" value={company.description || ''} onChange={(e) => setCompany({ ...company, description: e.target.value })} /></Field>
    </div>{error && <div className="error-message">{error}</div>}<div className="form-footer"><span>This profile appears on your job listings.</span><Button>Save company profile <Check size={16} /></Button></div></form>{toast && <Toast message={toast} />}
  </DashboardLayout>;
}

const emptyJob = { title: '', category: 'Engineering', employmentType: 'Full-time', location: '', salaryMin: '', salaryMax: '', experience: '', openings: 1, description: '', skills: '', responsibilities: '', qualifications: '', deadline: '' };
function JobForm() {
  const { id } = useParams();
  const [form, setForm] = useState(emptyJob);
  const [error, setError] = useState('');
  const [toast, notify] = useToast();
  const navigate = useNavigate();
  useEffect(() => {
    if (!id) return;
    api.get(`/jobs/mine`).then(({ data }) => {
      const job = data.jobs.find((item) => item._id === id);
      if (!job) return setError('This job could not be found.');
      setForm({ ...job, salaryMin: job.salaryMin || '', salaryMax: job.salaryMax || '', deadline: job.deadline ? new Date(job.deadline).toISOString().slice(0, 10) : '', skills: (job.skills || []).join(', '), responsibilities: (job.responsibilities || []).join('\n'), qualifications: (job.qualifications || []).join('\n') });
    }).catch((failure) => setError(errorMessage(failure)));
  }, [id]);
  async function submit(event) {
    event.preventDefault(); setError('');
    const payload = { ...form, skills: form.skills.split(',').map((item) => item.trim()).filter(Boolean), responsibilities: form.responsibilities.split('\n').map((item) => item.trim()).filter(Boolean), qualifications: form.qualifications.split('\n').map((item) => item.trim()).filter(Boolean) };
    try { if (id) await api.patch(`/jobs/${id}`, payload); else await api.post('/jobs', payload); notify(id ? 'Job updated successfully.' : 'Job posted successfully.'); navigate('/employer/jobs'); }
    catch (failure) { setError(errorMessage(failure)); }
  }
  return <DashboardLayout title="Post a new role" subtitle="Share a clear, thoughtful description of your opportunity." links={employerLinks}>
    <form className="panel form-panel" onSubmit={submit}><div className="form-grid">
      <Field label="Job title"><input className="input-control" required maxLength="140" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Product Designer" /></Field><Field label="Category"><select className="input-control" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{['Engineering', 'Design', 'Marketing', 'Human Resources', 'Finance', 'Sales', 'Customer Success', 'Other'].map((category) => <option key={category}>{category}</option>)}</select></Field>
      <Field label="Employment type"><select className="input-control" value={form.employmentType} onChange={(e) => setForm({ ...form, employmentType: e.target.value })}>{['Full-time', 'Part-time', 'Internship', 'Remote', 'Contract'].map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Location"><input className="input-control" required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="City, country or remote" /></Field>
      <Field label="Minimum salary (annual)"><input className="input-control" type="number" min="0" value={form.salaryMin} onChange={(e) => setForm({ ...form, salaryMin: e.target.value })} /></Field><Field label="Maximum salary (annual)"><input className="input-control" type="number" min="0" value={form.salaryMax} onChange={(e) => setForm({ ...form, salaryMax: e.target.value })} /></Field>
      <Field label="Experience"><input className="input-control" value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} placeholder="e.g. 2–4 years" /></Field><Field label="Number of openings"><input className="input-control" type="number" min="1" value={form.openings} onChange={(e) => setForm({ ...form, openings: e.target.value })} /></Field>
      <Field label="Job description" className="full-field"><textarea className="input-control" required rows="5" maxLength="12000" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What will this person work on?" /></Field>
      <Field label="Required skills" hint="Comma separated" className="full-field"><input className="input-control" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder="React, TypeScript, accessibility" /></Field>
      <Field label="Responsibilities" hint="One per line" className="full-field"><textarea className="input-control" rows="3" value={form.responsibilities} onChange={(e) => setForm({ ...form, responsibilities: e.target.value })} /></Field>
      <Field label="Qualifications" hint="One per line" className="full-field"><textarea className="input-control" rows="3" value={form.qualifications} onChange={(e) => setForm({ ...form, qualifications: e.target.value })} /></Field>
      <Field label="Application deadline"><input className="input-control" type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} /></Field>
    </div>{error && <div className="error-message">{error}</div>}<div className="form-footer"><span>Job listings are reviewed by the HireHub team.</span><Button>{id ? 'Save changes' : 'Publish job'} <ArrowRight size={16} /></Button></div></form>{toast && <Toast message={toast} />}
  </DashboardLayout>;
}

function ManageJobs() {
  const [jobs, setJobs] = useState([]);
  const [toast, notify] = useToast();
  const load = () => api.get('/jobs/mine').then(({ data }) => setJobs(data.jobs)).catch((error) => notify(errorMessage(error)));
  useEffect(() => { load(); }, []);
  async function toggle(job) {
    try { await api.patch(`/jobs/${job._id}`, { isActive: !job.isActive }); load(); notify(job.isActive ? 'Job paused.' : 'Job reactivated.'); }
    catch (error) { notify(errorMessage(error)); }
  }
  async function remove(job) {
    if (!window.confirm(`Delete “${job.title}”? This cannot be undone.`)) return;
    try { await api.delete(`/jobs/${job._id}`); setJobs((items) => items.filter((item) => item._id !== job._id)); notify('Job removed.'); }
    catch (error) { notify(errorMessage(error)); }
  }
  return <DashboardLayout title="Manage jobs" subtitle="Keep your openings accurate and your hiring on track." links={employerLinks}>
    <div className="manage-toolbar"><span>{jobs.length} job posts</span><Link className="button button-primary" to="/employer/jobs/new"><Plus size={17} /> Post a role</Link></div>
    {jobs.length ? <div className="table-card"><table><thead><tr><th>ROLE</th><th>APPLICANTS</th><th>STATUS</th><th>POSTED</th><th /></tr></thead><tbody>{jobs.map((job) => <tr key={job._id}><td><strong className="table-job-title">{job.title}</strong><small>{job.location}</small></td><td><Link to={`/employer/applicants?job=${job._id}`}>View applicants <ArrowRight size={13} /></Link></td><td><span className={statusClass(job.moderationStatus)}>{job.moderationStatus === 'approved' ? job.isActive ? 'Active' : 'Paused' : job.moderationStatus}</span></td><td>{new Date(job.createdAt).toLocaleDateString()}</td><td><div className="row-actions"><Link className="table-action" to={`/employer/jobs/${job._id}/edit`}>Edit</Link><button className="table-action" onClick={() => toggle(job)}>{job.isActive ? 'Pause' : 'Activate'}</button><button className="table-action danger-text" onClick={() => remove(job)}>Delete</button></div></td></tr>)}</tbody></table></div> : <EmptyDashboard icon={BriefcaseBusiness} title="Your next great hire starts with a post" copy="Create a role to meet thoughtful candidates." action="Post your first job" to="/employer/jobs/new" />}
    {toast && <Toast message={toast} />}
  </DashboardLayout>;
}

function Applicants() {
  const [applications, setApplications] = useState([]);
  const [filter, setFilter] = useState('');
  const [toast, notify] = useToast();
  const [drafts, setDrafts] = useState({});
  const [selectedApplicant, setSelectedApplicant] = useState(null);
  const [params] = useSearchParams();
  const load = () => api.get('/applications/for-employer').then(({ data }) => setApplications(data.applications)).catch((error) => notify(errorMessage(error)));
  useEffect(() => { load(); }, []);
  async function update(item, status = item.status, extra = {}) {
    try { await api.patch(`/applications/${item._id}/status`, { status, ...extra }); notify(`Application updated.`); load(); }
    catch (error) { notify(errorMessage(error)); }
  }
  async function download(item) {
    try { const response = await api.get(`/resumes/${item.resume._id}/download`, { responseType: 'blob' }); const url = URL.createObjectURL(response.data); const link = document.createElement('a'); link.href = url; link.download = item.resume.originalName; link.click(); URL.revokeObjectURL(url); }
    catch (error) { notify(errorMessage(error)); }
  }
  const filtered = applications.filter((item) => (!filter || item.status === filter) && (!params.get('job') || item.job?._id === params.get('job')));
  return <DashboardLayout title="Applicants" subtitle="Get to know the people interested in your roles." links={employerLinks}>
    <div className="manage-toolbar"><span>{filtered.length} candidates</span><select className="select-small" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="">All statuses</option>{['Applied', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Selected', 'Rejected'].map((status) => <option key={status}>{status}</option>)}</select></div>
    {filtered.length ? <div className="candidate-list">{filtered.map((item) => {
      const draft = drafts[item._id] || {};
      return <article className="candidate-card panel" key={item._id}><span className="avatar candidate-avatar">{initials(item.applicant?.name)}</span><div className="candidate-main"><div className="candidate-title"><div><button className="candidate-name" onClick={() => setSelectedApplicant(item)}>{item.applicant?.name}</button><small>{item.applicant?.email} · Applied to {item.job?.title}</small></div><span className={statusClass(item.status)}>{item.status}</span></div><div className="skill-list">{item.applicant?.skills?.map((skill) => <span className="skill-chip" key={skill}>{skill}</span>)}</div><div className="candidate-details-fields"><label>Internal note<textarea className="input-control" rows="2" value={draft.internalNotes ?? item.internalNotes ?? ''} onChange={(e) => setDrafts({ ...drafts, [item._id]: { ...draft, internalNotes: e.target.value } })} placeholder="Private note for your hiring team" /></label><label>Interview time<input className="input-control" type="datetime-local" value={draft.interviewAt ?? (item.interviewAt ? new Date(item.interviewAt).toISOString().slice(0, 16) : '')} onChange={(e) => setDrafts({ ...drafts, [item._id]: { ...draft, interviewAt: e.target.value } })} /></label></div><div className="candidate-actions"><button className="button button-secondary button-small" onClick={() => download(item)}><FileText size={14} /> {item.resume?.originalName || 'Download resume'}</button><select className="select-small" value="" onChange={(e) => update(item, e.target.value)}><option value="" disabled>Update status…</option>{['Under Review', 'Shortlisted', 'Interview Scheduled', 'Selected', 'Rejected'].map((status) => <option key={status}>{status}</option>)}</select><button className="table-action" onClick={() => update(item, item.status, { internalNotes: draft.internalNotes ?? item.internalNotes ?? '', interviewAt: draft.interviewAt ?? item.interviewAt ?? '' })}>Save notes</button></div></div></article>;
    })}</div> : <EmptyDashboard icon={Users} title="Your candidate list is taking shape" copy="Applications to your job posts will appear here." action="Manage job posts" to="/employer/jobs" />}
    {selectedApplicant && <div className="modal-backdrop" onClick={() => setSelectedApplicant(null)}><section className="candidate-modal panel" onClick={(event) => event.stopPropagation()}><button className="icon-button modal-close" aria-label="Close candidate details" onClick={() => setSelectedApplicant(null)}><X size={18} /></button><span className="avatar profile-avatar">{initials(selectedApplicant.applicant?.name)}</span><h2>{selectedApplicant.applicant?.name}</h2><p>{selectedApplicant.applicant?.email}</p><p>{selectedApplicant.applicant?.phone || 'No phone provided'} · {selectedApplicant.applicant?.location || 'Location not provided'}</p><h3>About</h3><p>{selectedApplicant.applicant?.bio || 'No profile introduction provided.'}</p><h3>Skills</h3><div className="skill-list">{selectedApplicant.applicant?.skills?.map((skill) => <span className="skill-chip" key={skill}>{skill}</span>)}</div><Button className="full-button" onClick={() => download(selectedApplicant)}><FileText size={15} /> Download resume</Button></section></div>}
    {toast && <Toast message={toast} />}
  </DashboardLayout>;
}

function Notifications() {
  const [items, setItems] = useState([]);
  const [toast, notify] = useToast();
  const load = () => api.get('/notifications').then(({ data }) => setItems(data.notifications)).catch((error) => notify(errorMessage(error)));
  useEffect(() => { load(); }, []);
  async function read(item) { try { await api.patch(`/notifications/${item._id}/read`); setItems((entries) => entries.map((entry) => entry._id === item._id ? { ...entry, readAt: new Date() } : entry)); } catch (error) { notify(errorMessage(error)); } }
  async function readAll() { try { await api.patch('/notifications/read-all'); setItems((entries) => entries.map((entry) => ({ ...entry, readAt: new Date() }))); } catch (error) { notify(errorMessage(error)); } }
  return <section className="container page-section narrow-page"><div className="page-heading"><div><div className="eyebrow">YOUR HIREHUB</div><h1>Notifications</h1><p>Application updates and activity from your workspace.</p></div><Button variant="secondary" onClick={readAll}>Mark all read</Button></div>
    <div className="notification-list">{items.map((item) => <Link to={item.link || '/dashboard'} onClick={() => read(item)} className={`notification-item ${!item.readAt ? 'unread' : ''}`} key={item._id}><span className="notification-icon"><Bell size={17} /></span><div><strong>{item.title}</strong><p>{item.message}</p><small>{new Date(item.createdAt).toLocaleString()}</small></div>{!item.readAt && <span className="unread-dot" />}</Link>)}</div>
    {!items.length && <EmptyDashboard icon={Bell} title="All caught up" copy="New updates will show up here." />}{toast && <Toast message={toast} />}
  </section>;
}

function AdminDashboard() {
  const [data, setData] = useState(null);
  const [toast, notify] = useToast();
  useEffect(() => { api.get('/admin/stats').then(({ data }) => setData(data)).catch((error) => notify(errorMessage(error))); }, []);
  return <DashboardLayout title="Platform overview" subtitle="A clear view of HireHub's people, posts, and progress." links={adminLinks}>
    {data ? <><div className="stats-grid">{[['All users', data.stats.users, Users], ['Job seekers', data.stats.seekers, CircleUserRound], ['Employers', data.stats.employers, Building2], ['Job listings', data.stats.jobs, BriefcaseBusiness], ['Needs review', data.stats.pendingJobs, ShieldCheck], ['Applications', data.stats.applications, FileText]].map(([label, value, icon]) => <StatCard key={label} label={label} value={value} icon={icon} />)}</div><div className="admin-shortcuts"><Link to="/admin/users" className="panel"><Users /><strong>Manage accounts</strong><span>Review access and role details</span><ArrowRight /></Link><Link to="/admin/jobs" className="panel"><ShieldCheck /><strong>Review job posts</strong><span>{data.stats.pendingJobs} listings waiting for review</span><ArrowRight /></Link><Link to="/admin/applications" className="panel"><FileText /><strong>View applications</strong><span>Monitor platform activity</span><ArrowRight /></Link></div></> : <DashboardSkeleton />}{toast && <Toast message={toast} />}
  </DashboardLayout>;
}

function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [filter, setFilter] = useState('');
  const [toast, notify] = useToast();
  const load = () => api.get(`/admin/users?${filter ? `role=${filter}` : ''}`).then(({ data }) => setUsers(data.users)).catch((error) => notify(errorMessage(error)));
  useEffect(() => { load(); }, [filter]);
  async function toggle(user) { try { await api.patch(`/admin/users/${user._id}`, { isActive: !user.isActive }); load(); notify(user.isActive ? 'Account disabled.' : 'Account reactivated.'); } catch (error) { notify(errorMessage(error)); } }
  return <DashboardLayout title="People" subtitle="Manage accounts and platform access." links={adminLinks}><div className="manage-toolbar"><span>{users.length} accounts</span><select className="select-small" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="">All roles</option>{['seeker', 'employer', 'admin'].map((role) => <option key={role}>{role}</option>)}</select></div>
    <div className="table-card"><table><thead><tr><th>PERSON</th><th>ROLE</th><th>JOINED</th><th>STATUS</th><th /></tr></thead><tbody>{users.map((user) => <tr key={user._id}><td><strong className="table-job-title">{user.name}</strong><small>{user.email}</small></td><td>{user.role}</td><td>{new Date(user.createdAt).toLocaleDateString()}</td><td><span className={statusClass(user.isActive ? 'Active' : 'Rejected')}>{user.isActive ? 'Active' : 'Disabled'}</span></td><td><button className="table-action" onClick={() => toggle(user)}>{user.isActive ? 'Disable' : 'Reactivate'}</button></td></tr>)}</tbody></table></div>{toast && <Toast message={toast} />}
  </DashboardLayout>;
}

function AdminJobs() {
  const [jobs, setJobs] = useState([]);
  const [toast, notify] = useToast();
  const load = () => api.get('/admin/jobs').then(({ data }) => setJobs(data.jobs)).catch((error) => notify(errorMessage(error)));
  useEffect(() => { load(); }, []);
  async function moderate(job, status) { try { await api.patch(`/admin/jobs/${job._id}/moderate`, { status }); load(); notify(`Job ${status}.`); } catch (error) { notify(errorMessage(error)); } }
  async function remove(job) { if (!window.confirm('Remove this job permanently?')) return; try { await api.delete(`/jobs/${job._id}`); load(); notify('Job removed.'); } catch (error) { notify(errorMessage(error)); } }
  return <DashboardLayout title="Job moderation" subtitle="Review listings to keep opportunities safe and useful." links={adminLinks}><div className="table-card"><table><thead><tr><th>ROLE / COMPANY</th><th>EMPLOYER</th><th>POSTED</th><th>REVIEW</th><th /></tr></thead><tbody>{jobs.map((job) => <tr key={job._id}><td><strong className="table-job-title">{job.title}</strong><small>{job.company?.name}</small></td><td>{job.postedBy?.name}</td><td>{new Date(job.createdAt).toLocaleDateString()}</td><td><span className={statusClass(job.moderationStatus)}>{job.moderationStatus}</span></td><td><div className="row-actions">{job.moderationStatus !== 'approved' && <button className="table-action" onClick={() => moderate(job, 'approved')}>Approve</button>}{job.moderationStatus !== 'rejected' && <button className="table-action danger-text" onClick={() => moderate(job, 'rejected')}>Reject</button>}<button className="table-action danger-text" onClick={() => remove(job)}>Remove</button></div></td></tr>)}</tbody></table></div>{toast && <Toast message={toast} />}
  </DashboardLayout>;
}

function AdminApplications() {
  const [applications, setApplications] = useState([]);
  const [toast, notify] = useToast();
  useEffect(() => { api.get('/admin/applications').then(({ data }) => setApplications(data.applications)).catch((error) => notify(errorMessage(error))); }, []);
  return <DashboardLayout title="Platform applications" subtitle="Monitor application volume and status across HireHub." links={adminLinks}><div className="table-card"><table><thead><tr><th>CANDIDATE</th><th>ROLE</th><th>APPLIED</th><th>STATUS</th></tr></thead><tbody>{applications.map((item) => <tr key={item._id}><td><strong className="table-job-title">{item.applicant?.name}</strong><small>{item.applicant?.email}</small></td><td>{item.job?.title}</td><td>{new Date(item.createdAt).toLocaleDateString()}</td><td><span className={statusClass(item.status)}>{item.status}</span></td></tr>)}</tbody></table></div>{toast && <Toast message={toast} />}
  </DashboardLayout>;
}

function AdminReports() {
  const [reports, setReports] = useState([]);
  const [toast, notify] = useToast();
  const load = () => api.get('/admin/reports').then(({ data }) => setReports(data.reports)).catch((error) => notify(errorMessage(error)));
  useEffect(() => { load(); }, []);
  async function resolve(report, status) {
    try { await api.patch(`/admin/reports/${report._id}`, { status }); load(); notify(`Report ${status}.`); }
    catch (error) { notify(errorMessage(error)); }
  }
  return <DashboardLayout title="Job reports" subtitle="Review community reports and take action on problematic listings." links={adminLinks}>
    {reports.length ? <div className="candidate-list">{reports.map((report) => <article className="candidate-card panel" key={report._id}><span className="report-icon"><ShieldCheck size={19} /></span><div className="candidate-main"><div className="candidate-title"><div><strong>{report.reason}</strong><small>{report.job?.title || 'Job removed'} · Reported by {report.reporter?.name} · {new Date(report.createdAt).toLocaleDateString()}</small></div><span className={statusClass(report.status === 'open' ? 'Under Review' : report.status)}>{report.status}</span></div><p className="report-details">{report.details || 'No additional details supplied.'}</p>{report.status === 'open' && <div className="candidate-actions"><button className="button button-secondary button-small" onClick={() => resolve(report, 'dismissed')}>Dismiss report</button><button className="button button-primary button-small" onClick={() => resolve(report, 'actioned')}>Mark actioned</button><Link className="table-action danger-text" to={`/admin/jobs`}>Review listing</Link></div>}</div></article>)}</div> : <EmptyDashboard icon={ShieldCheck} title="No job reports to review" copy="Community reports will appear here." />}{toast && <Toast message={toast} />}
  </DashboardLayout>;
}

function CompanyPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get(`/companies/${id}`).then(({ data: result }) => setData(result)).catch((failure) => setError(errorMessage(failure))); }, [id]);
  if (error) return <section className="container page-section empty-state"><h1>Company not found</h1><p>{error}</p><Link className="button button-secondary" to="/jobs">Browse jobs</Link></section>;
  if (!data) return <section className="container page-section"><div className="skeleton detail-skeleton" /></section>;
  return <section className="container page-section company-public"><Link className="back-link" to="/jobs">← Browse jobs</Link><div className="company-public-head"><span className="company-avatar large">{initials(data.company.name)}</span><div><div className="eyebrow">{data.company.industry || 'COMPANY PROFILE'}</div><h1>{data.company.name}</h1><p>{[data.company.location, data.company.size].filter(Boolean).join(' · ')}</p>{data.company.website && <a className="text-link" href={data.company.website} target="_blank" rel="noreferrer">Visit website <ExternalLink size={14} /></a>}</div></div><div className="company-public-description"><h2>About the company</h2><p>{data.company.description || 'More about this team is coming soon.'}</p></div><div className="section-heading"><div><h2>Open roles</h2><p>Explore opportunities with {data.company.name}.</p></div></div>{data.jobs.length ? <div className="job-grid">{data.jobs.map((job) => <JobCard key={job._id} job={job} />)}</div> : <EmptyDashboard icon={BriefcaseBusiness} title="No open roles right now" copy="Check back for future opportunities." />}</section>;
}

function EmptyDashboard({ icon: Icon, title, copy, action, to }) {
  return <div className="empty-state panel"><span className="empty-icon"><Icon size={24} /></span><h3>{title}</h3><p>{copy}</p>{action && to && <Link className="button button-secondary" to={to}>{action} <ArrowRight size={15} /></Link>}</div>;
}

function Toast({ message }) { return <div className="toast"><CheckCircle2 size={18} />{message}</div>; }

export default function App() {
  const [toast, setToast] = useState('');
  const { user } = useAuth();
  useEffect(() => {
    const theme = localStorage.getItem('hirehub_theme') || 'light';
    document.documentElement.dataset.theme = theme;
  }, []);
  const globalToast = useMemo(() => (message) => { setToast(message); window.setTimeout(() => setToast(''), 3000); }, []);
  return <Shell onToast={globalToast}>
    <Routes>
      <Route path="/" element={<Home />} /><Route path="/jobs" element={<JobsPage />} /><Route path="/jobs/:id" element={<JobDetail />} /><Route path="/companies/:id" element={<CompanyPage />} />
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <AuthPage mode="login" />} /><Route path="/register" element={user ? <Navigate to="/" replace /> : <AuthPage mode="register" />} /><Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/dashboard" element={<Protected roles={['seeker']}><Dashboard role="seeker" /></Protected>} />
      <Route path="/applications" element={<Protected roles={['seeker']}><ApplicationsPage /></Protected>} /><Route path="/saved" element={<Protected roles={['seeker']}><SavedPage /></Protected>} /><Route path="/recommendations" element={<Protected roles={['seeker']}><RecommendationsPage /></Protected>} />
      <Route path="/profile" element={<Protected><ProfilePage /></Protected>} /><Route path="/resumes" element={<Protected roles={['seeker']}><ResumePage /></Protected>} /><Route path="/notifications" element={<Protected><Notifications /></Protected>} />
      <Route path="/employer" element={<Protected roles={['employer']}><Dashboard role="employer" /></Protected>} /><Route path="/employer/jobs" element={<Protected roles={['employer']}><ManageJobs /></Protected>} /><Route path="/employer/jobs/new" element={<Protected roles={['employer']}><JobForm /></Protected>} /><Route path="/employer/applicants" element={<Protected roles={['employer']}><Applicants /></Protected>} /><Route path="/company/profile" element={<Protected roles={['employer']}><CompanyProfile /></Protected>} />
      <Route path="/employer/jobs/:id/edit" element={<Protected roles={['employer']}><JobForm /></Protected>} />
      <Route path="/admin" element={<Protected roles={['admin']}><AdminDashboard /></Protected>} /><Route path="/admin/users" element={<Protected roles={['admin']}><AdminUsers /></Protected>} /><Route path="/admin/jobs" element={<Protected roles={['admin']}><AdminJobs /></Protected>} /><Route path="/admin/reports" element={<Protected roles={['admin']}><AdminReports /></Protected>} /><Route path="/admin/applications" element={<Protected roles={['admin']}><AdminApplications /></Protected>} />
      <Route path="*" element={<NotFound />} />
    </Routes>
    {toast && <Toast message={toast} />}
  </Shell>;
}

function NotFound() { return <section className="container page-section empty-state"><span className="eyebrow">404 · PAGE NOT FOUND</span><h1>Looks like a wrong turn.</h1><p>The page you’re looking for isn’t here, but the right role might be.</p><Link to="/jobs" className="button button-primary">Browse open jobs <ArrowRight size={16} /></Link></section>; }
