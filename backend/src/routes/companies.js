import { Router } from 'express';
import Company from '../models/Company.js';
import Job from '../models/Job.js';
import { authenticate, allowRoles } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';

const router = Router();
router.get('/mine', authenticate, allowRoles('employer'), asyncHandler(async (req, res) => {
  res.json({ company: await Company.findOne({ owner: req.user._id }) });
}));

router.put('/mine', authenticate, allowRoles('employer'), asyncHandler(async (req, res) => {
  const fields = ['name', 'website', 'industry', 'size', 'location', 'description', 'logoUrl'];
  const values = {};
  for (const key of fields) if (req.body[key] !== undefined) values[key] = req.body[key];
  if (!values.name && !await Company.exists({ owner: req.user._id })) throw new ApiError(400, 'Company name is required');
  const company = await Company.findOneAndUpdate(
    { owner: req.user._id }, { $set: values, $setOnInsert: { owner: req.user._id } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  );
  res.json({ company });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id).select('-owner');
  if (!company) throw new ApiError(404, 'Company not found');
  const jobs = await Job.find({ company: company._id, moderationStatus: 'approved', isActive: true }).sort({ createdAt: -1 });
  res.json({ company, jobs });
}));

export default router;
