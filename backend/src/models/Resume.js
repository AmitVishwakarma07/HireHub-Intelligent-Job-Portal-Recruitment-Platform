import mongoose from 'mongoose';

const resumeSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  originalName: { type: String, required: true },
  storedName: { type: String, required: true, unique: true },
  mimeType: { type: String, required: true },
  size: { type: Number, required: true },
  extractedText: { type: String, maxlength: 20000 },
  extractedInfo: {
    name: String,
    email: String,
    phone: String,
    skills: [String],
    education: String,
    experience: String,
  },
}, { timestamps: true });

export default mongoose.model('Resume', resumeSchema);
