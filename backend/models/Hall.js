const mongoose = require('mongoose');

const hallSchema = new mongoose.Schema({
  name: { type: String, required: true },
  type: { type: String, enum: ['2D', '3D', 'IMAX'], default: '2D' },
  totalSeats: Number,
}, { timestamps: true });

module.exports = mongoose.model('Hall', hallSchema);
