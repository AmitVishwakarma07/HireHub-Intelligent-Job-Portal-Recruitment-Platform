import mongoose from 'mongoose';

const jobReportSchema = new mongoose.Schema({
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
  reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reason: { type: String, enum: ['Misleading listing', 'Inappropriate content', 'Scam or suspicious activity', 'Expired or incorrect details', 'Other'], required: true },
  details: { type: String, trim: true, maxlength: 2000 },
  status: { type: String, enum: ['open', 'actioned', 'dismissed'], default: 'open' },
  adminNote: { type: String, trim: true, maxlength: 2000 },
}, { timestamps: true });

jobReportSchema.index({ job: 1, reporter: 1 }, { unique: true });
jobReportSchema.index({ status: 1, createdAt: -1 });
export default mongoose.model('JobReport', jobReportSchema);
