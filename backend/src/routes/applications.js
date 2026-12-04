import { Router } from 'express';
import Application from '../models/Application.js';
import Job from '../models/Job.js';
import Resume from '../models/Resume.js';
import { authenticate, allowRoles } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { notify } from '../services/notifications.js';

const router = Router();

router.get('/mine', authenticate, allowRoles('seeker'), asyncHandler(async (req, res) => {
  const applications = await Application.find({ applicant: req.user._id }).sort({ createdAt: -1 })
    .populate({ path: 'job', populate: { path: 'company', select: 'name logoUrl' } })
    .populate('resume', 'originalName size createdAt');
  res.json({ applications });
}));

router.get('/for-employer', authenticate, allowRoles('employer'), asyncHandler(async (req, res) => {
  const ownedJobs = await Job.find({ postedBy: req.user._id }).select('_id');
  const applications = await Application.find({ job: { $in: ownedJobs.map((job) => job._id) } })
    .select('+internalNotes').sort({ createdAt: -1 })
    .populate('job', 'title')
    .populate('applicant', 'name email phone location skills bio')
    .populate('resume', 'originalName size');
  res.json({ applications });
}));

router.post('/:jobId', authenticate, allowRoles('seeker'), asyncHandler(async (req, res) => {
  const job = await Job.findOne({ _id: req.params.jobId, moderationStatus: 'approved', isActive: true });
  if (!job) throw new ApiError(404, 'Job not found');
  if (job.deadline && job.deadline < new Date()) throw new ApiError(400, 'The application deadline has passed');
  const resume = await Resume.findOne({ _id: req.body.resumeId, owner: req.user._id });
  if (!resume) throw new ApiError(400, 'Upload or select your resume before applying');
  const application = await Application.create({
    job: job._id, applicant: req.user._id, resume: resume._id, coverLetter: req.body.coverLetter,
  });
  await notify(req.user._id, 'application', 'Application submitted', `Your application for ${job.title} was submitted.`, '/applications');
  await notify(job.postedBy, 'applicant', 'New job applicant', `${req.user.name} applied for ${job.title}.`, '/employer/applicants');
  res.status(201).json({ application });
}));

router.patch('/:id/status', authenticate, allowRoles('employer'), asyncHandler(async (req, res) => {
  const application = await Application.findById(req.params.id).populate('job', 'title postedBy');
  if (!application || String(application.job.postedBy) !== String(req.user._id)) throw new ApiError(404, 'Application not found');
  const allowed = ['Applied', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Selected', 'Rejected'];
  if (!allowed.includes(req.body.status)) throw new ApiError(400, 'Invalid application status');
  application.status = req.body.status;
  if (req.body.internalNotes !== undefined) application.internalNotes = req.body.internalNotes;
  if (req.body.interviewAt !== undefined) application.interviewAt = req.body.interviewAt || undefined;
  await application.save();
  await notify(application.applicant, 'status', 'Application status updated', `Your application for ${application.job.title} is now ${application.status}.`, '/applications');
  res.json({ application });
}));

router.patch('/:id/withdraw', authenticate, allowRoles('seeker'), asyncHandler(async (req, res) => {
  const application = await Application.findOne({ _id: req.params.id, applicant: req.user._id });
  if (!application) throw new ApiError(404, 'Application not found');
  if (!['Applied', 'Under Review'].includes(application.status)) throw new ApiError(400, 'This application can no longer be withdrawn');
  application.status = 'Withdrawn';
  await application.save();
  res.json({ application });
}));

export default router;
