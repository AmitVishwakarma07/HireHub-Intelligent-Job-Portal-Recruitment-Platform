import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, required: true, maxlength: 60 },
  title: { type: String, required: true, maxlength: 160 },
  message: { type: String, required: true, maxlength: 1000 },
  link: { type: String, maxlength: 250 },
  readAt: { type: Date, default: null },
}, { timestamps: true });

export default mongoose.model('Notification', notificationSchema);
