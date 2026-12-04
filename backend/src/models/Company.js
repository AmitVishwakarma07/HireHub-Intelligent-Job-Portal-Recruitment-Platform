import mongoose from 'mongoose';

const companySchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  website: { type: String, trim: true, maxlength: 250, match: /^https?:\/\/.+/i },
  industry: { type: String, trim: true, maxlength: 100 },
  size: { type: String, trim: true, maxlength: 50 },
  location: { type: String, trim: true, maxlength: 120 },
  description: { type: String, trim: true, maxlength: 3000 },
  logoUrl: { type: String, trim: true },
}, { timestamps: true });

export default mongoose.model('Company', companySchema);
