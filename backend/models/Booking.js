const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  movieTitle: {
    type: String,
    required: true
  },
  theatreLocation: {
    type: String,
    required: true
  },
  totalPrice: {
    type: Number,
    required: true
  },
  showDate: {
    type: Date,
    required: true
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'completed', 'failed', 'refunded'],
    default: 'pending'
  },
  paymentId: String,
  transactionId: String,
  paymentDate: Date,
  bookingStatus: {
    type: String,
    enum: ['active', 'cancelled', 'completed'],
    default: 'active'
  },
  cancellationRequested: {
    type: Boolean,
    default: false
  },
  cancellationReason: String,
  cancellationCharge: Number,
  refundAmount: Number,
  cancellationDate: Date,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Booking', bookingSchema);
