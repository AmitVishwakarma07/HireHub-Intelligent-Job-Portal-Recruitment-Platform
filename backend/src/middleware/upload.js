import multer from 'multer';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ApiError } from '../utils/ApiError.js';

const uploadDirectory = fileURLToPath(new URL('../../uploads/', import.meta.url));
fs.mkdirSync(uploadDirectory, { recursive: true });
const allowedTypes = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

export const resumeUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, uploadDirectory),
    filename: (_req, file, callback) => callback(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: Number(process.env.MAX_RESUME_SIZE_MB || 5) * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!allowedTypes.has(file.mimetype) || !['.pdf', '.docx'].includes(path.extname(file.originalname).toLowerCase())) {
      return callback(new ApiError(400, 'Upload a PDF or DOCX resume'));
    }
    callback(null, true);
  },
});
