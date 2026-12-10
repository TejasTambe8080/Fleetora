const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  type: {
    type: String,
    enum: [
      'task_assigned',
      'camera_requested',
      'sobriety_alert',
      'sobriety_verified',
      'trip_started',
      'trip_approval_requested',
      'trip_approved',
      'trip_completed',
      'invoice_sent'
    ],
    required: true
  },
  title: { type: String, required: true },
  message: { type: String, required: true },
  relatedTrip: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip' },
  relatedInvoice: { type: mongoose.Schema.Types.ObjectId, ref: 'Invoice' },
  isRead: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('Notification', notificationSchema);
