import { Router } from 'express';
import authRoutes from './auth.js';
import jobRoutes from './jobs.js';
import applicationRoutes from './applications.js';
import resumeRoutes from './resumes.js';
import companyRoutes from './companies.js';
import notificationRoutes from './notifications.js';
import adminRoutes from './admin.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import User from '../models/User.js';
import Application from '../models/Application.js';
import SavedJob from '../models/SavedJob.js';
import { ApiError } from '../utils/ApiError.js';

const router = Router();
router.use('/auth', authRoutes);
router.use('/jobs', jobRoutes);
router.use('/applications', applicationRoutes);
router.use('/resumes', resumeRoutes);
router.use('/companies', companyRoutes);
router.use('/notifications', notificationRoutes);
router.use('/admin', adminRoutes);

router.get('/profile', authenticate, asyncHandler(async (req, res) => {
  res.json({ user: req.user });
}));

router.patch('/profile', authenticate, asyncHandler(async (req, res) => {
  const allowed = ['name', 'phone', 'location', 'bio', 'skills'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) req.user[key] = req.body[key];
  }
  await req.user.save();
  res.json({ user: req.user });
}));

router.get('/dashboard', authenticate, asyncHandler(async (req, res) => {
  if (req.user.role === 'seeker') {
    const [applications, savedJobs] = await Promise.all([
      Application.find({ applicant: req.user._id }).select('status createdAt'),
      SavedJob.countDocuments({ user: req.user._id }),
    ]);
    const counts = applications.reduce((result, item) => {
      result.total += 1;
      result[item.status] = (result[item.status] || 0) + 1;
      return result;
    }, { total: 0 });
    const monthly = {};
    for (const item of applications) {
      const month = item.createdAt.toISOString().slice(0, 7);
      monthly[month] = (monthly[month] || 0) + 1;
    }
    return res.json({
      stats: { applications: counts.total, pending: (counts.Applied || 0) + (counts['Under Review'] || 0), shortlisted: counts.Shortlisted || 0, rejected: counts.Rejected || 0, savedJobs },
      monthly: Object.entries(monthly).sort(([a], [b]) => a.localeCompare(b)).slice(-6).map(([month, total]) => ({ month, total })),
      statuses: Object.entries(counts).filter(([key]) => key !== 'total').map(([status, total]) => ({ status, total })),
    });
  }
  if (req.user.role === 'employer') {
    const Job = (await import('../models/Job.js')).default;
    const jobs = await Job.find({ postedBy: req.user._id }).select('_id title');
    const jobIds = jobs.map((job) => job._id);
    const [totalApplicants, shortlisted, statusRows] = await Promise.all([
      Application.countDocuments({ job: { $in: jobIds } }),
      Application.countDocuments({ job: { $in: jobIds }, status: 'Shortlisted' }),
      Application.aggregate([{ $match: { job: { $in: jobIds } } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    ]);
    return res.json({
      stats: { jobs: jobs.length, applicants: totalApplicants, shortlisted },
      statuses: statusRows.map(({ _id: status, count: total }) => ({ status, total })),
    });
  }
  throw new ApiError(403, 'Use the admin dashboard');
}));

export default router;
