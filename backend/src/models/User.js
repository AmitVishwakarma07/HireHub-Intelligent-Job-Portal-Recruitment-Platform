import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 8, select: false },
  role: { type: String, enum: ['seeker', 'employer', 'admin'], default: 'seeker' },
  phone: { type: String, trim: true, maxlength: 30 },
  location: { type: String, trim: true, maxlength: 120 },
  bio: { type: String, trim: true, maxlength: 2000 },
  skills: [{ type: String, trim: true, maxlength: 60 }],
  resetToken: { type: String, select: false },
  resetExpires: { type: Date, select: false },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

userSchema.pre('save', async function hashPassword() {
  if (this.isModified('password')) this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function comparePassword(password) {
  return bcrypt.compare(password, this.password);
};

export default mongoose.model('User', userSchema);
