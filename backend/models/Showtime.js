const mongoose = require('mongoose');

const showtimeSchema = new mongoose.Schema({
  movie: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Movie',
    required: true,
  },
  hall: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Hall',
    required: true,
  },
  date: {
    type: Date,
    required: true,
  },
  startTime: {
    type: String,
    required: true,
    trim: true,
  },
  endTime: {
    type: String,
    required: true,
    trim: true,
  },
  timezone: {
    type: String,
    default: 'UTC',
    trim: true,
  },
  startsAtUTC: {
    type: Date,
  },
  endsAtUTC: {
    type: Date,
  },
  availableSeats: {
    type: Number,
  },
  bookedSeats: {
    type: Number,
    default: 0,
    min: 0,
  },
  price: {
    type: Number,
    required: true,
    min: 0,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
}, { timestamps: true });

showtimeSchema.index({ hall: 1, startsAtUTC: 1, endsAtUTC: 1, isActive: 1 });

module.exports = mongoose.model('Showtime', showtimeSchema);
