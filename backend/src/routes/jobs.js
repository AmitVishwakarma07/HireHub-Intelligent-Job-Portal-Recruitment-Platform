import { Router } from 'express';
import Job from '../models/Job.js';
import Company from '../models/Company.js';
import Application from '../models/Application.js';
import SavedJob from '../models/SavedJob.js';
import JobReport from '../models/JobReport.js';
import { authenticate, allowRoles } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { scoreJobMatch } from '../utils/matching.js';

const router = Router();
const populateJob = (query) => query.populate('company', 'name logoUrl industry location website').populate('postedBy', 'name');
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get('/', asyncHandler(async (req, res) => {
  const page = Math.max(1, Math.floor(Number(req.query.page) || 1));
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
  const filter = { moderationStatus: 'approved', isActive: true };
  if (req.query.search) filter.$text = { $search: String(req.query.search).slice(0, 100) };
  if (req.query.category) filter.category = new RegExp(escapeRegex(req.query.category), 'i');
  if (req.query.location) filter.location = new RegExp(escapeRegex(req.query.location), 'i');
  if (req.query.type) filter.employmentType = req.query.type;
  if (req.query.salaryMin) {
    const salaryMin = Number(req.query.salaryMin);
    if (!Number.isFinite(salaryMin) || salaryMin < 0) throw new ApiError(400, 'Salary filter must be a non-negative number');
    filter.salaryMax = { $gte: salaryMin };
  }
  if (req.query.experience) filter.experience = new RegExp(escapeRegex(req.query.experience), 'i');
  const sortMap = { newest: { createdAt: -1 }, salary: { salaryMax: -1 }, relevance: { createdAt: -1 } };
  const sort = sortMap[req.query.sort] || sortMap.newest;
  const [jobs, total] = await Promise.all([
    populateJob(Job.find(filter).sort(sort).skip((page - 1) * limit).limit(limit)),
    Job.countDocuments(filter),
  ]);
  res.json({ jobs, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}));

router.get('/mine', authenticate, allowRoles('employer'), asyncHandler(async (req, res) => {
  const jobs = await populateJob(Job.find({ postedBy: req.user._id }).sort({ createdAt: -1 }));
  res.json({ jobs });
}));

router.get('/saved', authenticate, allowRoles('seeker'), asyncHandler(async (req, res) => {
  const entries = await SavedJob.find({ user: req.user._id }).sort({ createdAt: -1 }).populate({
    path: 'job', populate: { path: 'company', select: 'name logoUrl location' },
  });
  res.json({ jobs: entries.map((entry) => entry.job).filter(Boolean) });
}));

router.get('/recommendations', authenticate, allowRoles('seeker'), asyncHandler(async (req, res) => {
  const jobs = await Job.find({ moderationStatus: 'approved', isActive: true }).populate('company', 'name logoUrl location').limit(200);
  const recommendations = jobs.map((job) => ({ job, match: scoreJobMatch(req.user.skills || [], job.skills || []) }))
    .sort((a, b) => b.match.percentage - a.match.percentage || b.job.createdAt - a.job.createdAt);
  res.json({ recommendations });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const job = await populateJob(Job.findById(req.params.id));
  if (!job || job.moderationStatus !== 'approved' || !job.isActive) throw new ApiError(404, 'Job not found');
  res.json({ job });
}));

router.post('/', authenticate, allowRoles('employer'), asyncHandler(async (req, res) => {
  const company = await Company.findOne({ owner: req.user._id });
  if (!company) throw new ApiError(400, 'Create a company profile before posting a job');
  const { title, description, category, employmentType, location } = req.body;
  if (!title || !description || !category || !employmentType || !location) throw new ApiError(400, 'Complete all required job details');
  const job = await Job.create({ ...req.body, company: company._id, postedBy: req.user._id });
  res.status(201).json({ job });
}));

router.patch('/:id', authenticate, allowRoles('employer'), asyncHandler(async (req, res) => {
  const job = await Job.findOne({ _id: req.params.id, postedBy: req.user._id });
  if (!job) throw new ApiError(404, 'Job not found');
  const fields = ['title', 'description', 'skills', 'category', 'employmentType', 'location', 'salaryMin', 'salaryMax', 'experience', 'deadline', 'openings', 'responsibilities', 'qualifications', 'isActive'];
  for (const key of fields) if (req.body[key] !== undefined) job[key] = req.body[key];
  await job.save();
  res.json({ job });
}));

router.delete('/:id', authenticate, allowRoles('employer', 'admin'), asyncHandler(async (req, res) => {
  const filter = { _id: req.params.id };
  if (req.user.role !== 'admin') filter.postedBy = req.user._id;
  const job = await Job.findOneAndDelete(filter);
  if (!job) throw new ApiError(404, 'Job not found');
  res.json({ message: 'Job removed' });
}));

router.post('/:id/save', authenticate, allowRoles('seeker'), asyncHandler(async (req, res) => {
  if (!await Job.exists({ _id: req.params.id, moderationStatus: 'approved', isActive: true })) throw new ApiError(404, 'Job not found');
  await SavedJob.updateOne({ user: req.user._id, job: req.params.id }, { $setOnInsert: { user: req.user._id, job: req.params.id } }, { upsert: true });
  res.status(201).json({ saved: true });
}));

router.delete('/:id/save', authenticate, allowRoles('seeker'), asyncHandler(async (req, res) => {
  await SavedJob.deleteOne({ user: req.user._id, job: req.params.id });
  res.json({ saved: false });
}));

router.get('/:id/application', authenticate, asyncHandler(async (req, res) => {
  const application = await Application.findOne({ job: req.params.id, applicant: req.user._id }).select('status');
  res.json({ application });
}));

router.post('/:id/report', authenticate, asyncHandler(async (req, res) => {
  const reason = req.body.reason;
  const allowedReasons = ['Misleading listing', 'Inappropriate content', 'Scam or suspicious activity', 'Expired or incorrect details', 'Other'];
  if (!allowedReasons.includes(reason)) throw new ApiError(400, 'Choose a valid report reason');
  if (!await Job.exists({ _id: req.params.id })) throw new ApiError(404, 'Job not found');
  await JobReport.create({ job: req.params.id, reporter: req.user._id, reason, details: req.body.details });
  res.status(201).json({ message: 'Thank you. Our team will review this listing.' });
}));

export default router;
