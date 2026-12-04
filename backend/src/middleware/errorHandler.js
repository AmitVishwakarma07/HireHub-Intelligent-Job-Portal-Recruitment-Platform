import { ApiError } from '../utils/ApiError.js';

export function notFound(_req, _res, next) {
  next(new ApiError(404, 'Route not found'));
}

export function errorHandler(error, _req, res, _next) {
  if (error.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ message: 'Resume exceeds the configured file size limit' });
  if (error.name === 'MulterError') return res.status(400).json({ message: 'Resume upload was invalid' });
  if (error.code === 11000) {
    return res.status(409).json({ message: 'A record with these details already exists' });
  }
  if (error.name === 'ValidationError') {
    return res.status(400).json({ message: error.message });
  }
  if (error.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid identifier' });
  }
  const status = error instanceof ApiError ? error.status : 500;
  if (status >= 500) console.error(error);
  return res.status(status).json({ message: status >= 500 ? 'An unexpected server error occurred' : error.message });
}
