import { Router } from 'express';
import User from '../models/User.js';
import Job from '../models/Job.js';
import Application from '../models/Application.js';
import JobReport from '../models/JobReport.js';
import { authenticate, allowRoles } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';

const router = Router();
router.use(authenticate, allowRoles('admin'));
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get('/stats', asyncHandler(async (_req, res) => {
  const [users, seekers, employers, jobs, pendingJobs, applications, openReports] = await Promise.all([
    User.countDocuments(), User.countDocuments({ role: 'seeker' }), User.countDocuments({ role: 'employer' }),
    Job.countDocuments(), Job.countDocuments({ moderationStatus: 'pending' }), Application.countDocuments(), JobReport.countDocuments({ status: 'open' }),
  ]);
  res.json({ stats: { users, seekers, employers, jobs, pendingJobs, applications, openReports } });
}));

router.get('/users', asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
  const filter = {};
  if (['seeker', 'employer', 'admin'].includes(req.query.role)) filter.role = req.query.role;
  if (req.query.search) filter.$or = [
    { name: new RegExp(escapeRegex(String(req.query.search).slice(0, 60)), 'i') },
    { email: new RegExp(escapeRegex(String(req.query.search).slice(0, 100)), 'i') },
  ];
  const [users, total] = await Promise.all([
    User.find(filter).select('name email role isActive createdAt').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter),
  ]);
  res.json({ users, pagination: { page, limit, total } });
}));

router.patch('/users/:id', asyncHandler(async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) throw new ApiError(400, 'You cannot disable your own admin account');
  if (typeof req.body.isActive !== 'boolean') throw new ApiError(400, 'isActive must be true or false');
  const user = await User.findByIdAndUpdate(req.params.id, { isActive: req.body.isActive }, { new: true }).select('name email role isActive');
  if (!user) throw new ApiError(404, 'User not found');
  res.json({ user });
}));

router.get('/jobs', asyncHandler(async (_req, res) => {
  const jobs = await Job.find().populate('company', 'name').populate('postedBy', 'name email').sort({ createdAt: -1 }).limit(200);
  res.json({ jobs });
}));

router.patch('/jobs/:id/moderate', asyncHandler(async (req, res) => {
  if (!['approved', 'rejected'].includes(req.body.status)) throw new ApiError(400, 'Status must be approved or rejected');
  const job = await Job.findByIdAndUpdate(req.params.id, { moderationStatus: req.body.status }, { new: true }).populate('postedBy', '_id');
  if (!job) throw new ApiError(404, 'Job not found');
  const { notify } = await import('../services/notifications.js');
  await notify(job.postedBy._id, 'moderation', `Job ${req.body.status}`, `Your job posting "${job.title}" was ${req.body.status}.`, '/employer/jobs');
  res.json({ job });
}));

router.get('/applications', asyncHandler(async (_req, res) => {
  const applications = await Application.find().sort({ createdAt: -1 }).limit(200)
    .populate('job', 'title').populate('applicant', 'name email').select('-internalNotes');
  res.json({ applications });
}));

router.get('/reports', asyncHandler(async (_req, res) => {
  const reports = await JobReport.find().sort({ createdAt: -1 }).limit(200)
    .populate('job', 'title moderationStatus postedBy').populate('reporter', 'name email');
  res.json({ reports });
}));

router.patch('/reports/:id', asyncHandler(async (req, res) => {
  if (!['actioned', 'dismissed'].includes(req.body.status)) throw new ApiError(400, 'Choose actioned or dismissed');
  const report = await JobReport.findByIdAndUpdate(req.params.id, {
    status: req.body.status, adminNote: req.body.adminNote,
  }, { new: true, runValidators: true }).populate('job', 'title');
  if (!report) throw new ApiError(404, 'Report not found');
  res.json({ report });
}));

export default router;
