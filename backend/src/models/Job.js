import mongoose from 'mongoose';

const jobSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 140 },
  company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  postedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  description: { type: String, required: true, maxlength: 12000 },
  skills: [{ type: String, trim: true }],
  category: { type: String, required: true, trim: true, maxlength: 80 },
  employmentType: { type: String, enum: ['Full-time', 'Part-time', 'Internship', 'Remote', 'Contract'], required: true },
  location: { type: String, required: true, trim: true, maxlength: 120 },
  salaryMin: { type: Number, min: 0, default: 0 },
  salaryMax: { type: Number, min: 0, default: 0 },
  experience: { type: String, trim: true, maxlength: 80 },
  deadline: { type: Date },
  openings: { type: Number, min: 1, default: 1 },
  responsibilities: [{ type: String, trim: true }],
  qualifications: [{ type: String, trim: true }],
  moderationStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

jobSchema.pre('validate', function validateSalaryRange() {
  if (this.salaryMin > 0 && this.salaryMax > 0 && this.salaryMin > this.salaryMax) {
    this.invalidate('salaryMax', 'Maximum salary must be greater than or equal to minimum salary');
  }
});

jobSchema.index({ title: 'text', description: 'text', category: 'text', skills: 'text' });
jobSchema.index({ moderationStatus: 1, isActive: 1, createdAt: -1 });
jobSchema.index({ postedBy: 1, createdAt: -1 });

export default mongoose.model('Job', jobSchema);
