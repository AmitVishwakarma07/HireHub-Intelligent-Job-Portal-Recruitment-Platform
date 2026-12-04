import { Router } from 'express';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';

const router = Router();
const publicUser = (user) => ({
  id: user._id, name: user.name, email: user.email, role: user.role,
  phone: user.phone, location: user.location, bio: user.bio, skills: user.skills,
});
const issueToken = (user) => jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

router.post('/register', asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name?.trim() || !email?.trim() || !password) throw new ApiError(400, 'Name, email, and password are required');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ApiError(400, 'Enter a valid email address');
  if (String(password).length < 8) throw new ApiError(400, 'Password must be at least 8 characters');
  if (role && !['seeker', 'employer'].includes(role)) throw new ApiError(400, 'Choose a valid account type');
  const user = await User.create({ name, email, password, role: role || 'seeker' });
  res.status(201).json({ token: issueToken(user), user: publicUser(user) });
}));

router.post('/login', asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email || '').toLowerCase() }).select('+password');
  if (!user || !user.isActive || !(await user.comparePassword(req.body.password || ''))) {
    throw new ApiError(401, 'Email or password is incorrect');
  }
  res.json({ token: issueToken(user), user: publicUser(user) });
}));

router.get('/me', authenticate, (req, res) => res.json({ user: publicUser(req.user) }));

router.post('/forgot-password', asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email || '').toLowerCase() }).select('+resetToken +resetExpires');
  const response = { message: 'If that email is registered, password reset instructions have been sent.' };
  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    user.resetToken = crypto.createHash('sha256').update(token).digest('hex');
    user.resetExpires = Date.now() + 30 * 60 * 1000;
    await user.save();
    if (process.env.NODE_ENV !== 'production') response.resetToken = token;
  }
  res.json(response);
}));

router.post('/reset-password/:token', asyncHandler(async (req, res) => {
  const tokenHash = crypto.createHash('sha256').update(req.params.token).digest('hex');
  const user = await User.findOne({ resetToken: tokenHash, resetExpires: { $gt: Date.now() } }).select('+password +resetToken +resetExpires');
  if (!user) throw new ApiError(400, 'Reset link is invalid or expired');
  if (!req.body.password || String(req.body.password).length < 8) throw new ApiError(400, 'Password must be at least 8 characters');
  user.password = req.body.password;
  user.resetToken = undefined;
  user.resetExpires = undefined;
  await user.save();
  res.json({ message: 'Password updated. You can now sign in.' });
}));

export default router;
