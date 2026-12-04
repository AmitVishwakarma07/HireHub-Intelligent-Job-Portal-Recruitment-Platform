import { Router } from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pdf from 'pdf-parse';
import mammoth from 'mammoth';
import Resume from '../models/Resume.js';
import Application from '../models/Application.js';
import Job from '../models/Job.js';
import { authenticate, allowRoles } from '../middleware/auth.js';
import { resumeUpload } from '../middleware/upload.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { extractResumeInfo } from '../utils/extractResumeInfo.js';

const router = Router();
const uploadDirectory = fileURLToPath(new URL('../../uploads/', import.meta.url));

router.get('/', authenticate, allowRoles('seeker'), asyncHandler(async (req, res) => {
  const resumes = await Resume.find({ owner: req.user._id }).select('-storedName -extractedText').sort({ createdAt: -1 });
  res.json({ resumes });
}));

router.post('/', authenticate, allowRoles('seeker'), resumeUpload.single('resume'), asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Choose a PDF or DOCX resume');
  let extractedText = '';
  try {
    const filePath = path.join(uploadDirectory, req.file.filename);
    const parsed = req.file.mimetype === 'application/pdf'
      ? await pdf(await fs.readFile(filePath))
      : await mammoth.extractRawText({ path: filePath });
    extractedText = (parsed.text || '').slice(0, 20000);
  } catch (error) {
    try {
      await fs.unlink(path.join(uploadDirectory, req.file.filename));
    } catch (cleanupError) {
      if (cleanupError.code !== 'ENOENT') throw cleanupError;
    }
    throw new ApiError(400, `Resume could not be read: ${error.message}`);
  }
  const resume = await Resume.create({
    owner: req.user._id, originalName: path.basename(req.file.originalname),
    storedName: req.file.filename, mimeType: req.file.mimetype, size: req.file.size, extractedText,
    extractedInfo: extractResumeInfo(extractedText),
  });
  res.status(201).json({ resume: { id: resume._id, originalName: resume.originalName, size: resume.size, extractedInfo: resume.extractedInfo } });
}));

router.put('/:id', authenticate, allowRoles('seeker'), resumeUpload.single('resume'), asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Choose a PDF or DOCX resume');
  const resume = await Resume.findOne({ _id: req.params.id, owner: req.user._id });
  if (!resume) {
    await fs.unlink(path.join(uploadDirectory, req.file.filename));
    throw new ApiError(404, 'Resume not found');
  }
  if (await Application.exists({ resume: resume._id })) {
    await fs.unlink(path.join(uploadDirectory, req.file.filename));
    throw new ApiError(409, 'This resume is attached to an application; upload a new resume instead');
  }
  const filePath = path.join(uploadDirectory, req.file.filename);
  let extractedText;
  try {
    const parsed = req.file.mimetype === 'application/pdf'
      ? await pdf(await fs.readFile(filePath))
      : await mammoth.extractRawText({ path: filePath });
    extractedText = (parsed.text || '').slice(0, 20000);
  } catch (error) {
    try {
      await fs.unlink(filePath);
    } catch (cleanupError) {
      if (cleanupError.code !== 'ENOENT') throw cleanupError;
    }
    throw new ApiError(400, `Resume could not be read: ${error.message}`);
  }
  const previousFile = path.join(uploadDirectory, resume.storedName);
  resume.originalName = path.basename(req.file.originalname);
  resume.storedName = req.file.filename;
  resume.mimeType = req.file.mimetype;
  resume.size = req.file.size;
  resume.extractedText = extractedText;
  resume.extractedInfo = extractResumeInfo(extractedText);
  await resume.save();
  try {
    await fs.unlink(previousFile);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  res.json({ resume: { id: resume._id, originalName: resume.originalName, size: resume.size, extractedInfo: resume.extractedInfo } });
}));

router.get('/:id/download', authenticate, asyncHandler(async (req, res) => {
  const resume = await Resume.findById(req.params.id);
  if (!resume) throw new ApiError(404, 'Resume not found');
  let permitted = String(resume.owner) === String(req.user._id) || req.user.role === 'admin';
  if (!permitted && req.user.role === 'employer') {
    const application = await Application.findOne({ resume: resume._id }).populate('job', 'postedBy');
    permitted = Boolean(application && String(application.job.postedBy) === String(req.user._id));
  }
  if (!permitted) throw new ApiError(403, 'You do not have permission to access this resume');
  res.download(path.join(uploadDirectory, resume.storedName), resume.originalName, (error) => {
    if (error && !res.headersSent) res.status(404).json({ message: 'Resume file is unavailable' });
  });
}));

router.delete('/:id', authenticate, allowRoles('seeker'), asyncHandler(async (req, res) => {
  const resume = await Resume.findOne({ _id: req.params.id, owner: req.user._id });
  if (!resume) throw new ApiError(404, 'Resume not found');
  if (await Application.exists({ resume: resume._id })) throw new ApiError(409, 'This resume is attached to an application and cannot be removed');
  await fs.unlink(path.join(uploadDirectory, resume.storedName)).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
  });
  await resume.deleteOne();
  res.json({ message: 'Resume deleted' });
}));

export default router;
