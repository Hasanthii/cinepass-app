const mongoose = require('mongoose');

const seatSchema = new mongoose.Schema({
  hall: { type: mongoose.Schema.Types.ObjectId, ref: 'Hall', required: true },
  row: { type: String, required: true },
  number: { type: Number, required: true },
  code: { type: String, required: true }, // e.g., "A1"
  status: { type: String, enum: ['available', 'booked', 'reserved'], default: 'available' },
}, { timestamps: true });

module.exports = mongoose.model('Seat', seatSchema);
