const mongoose = require('mongoose');

const seatSchema = new mongoose.Schema(
  {
    showtime: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Showtime',
      required: true,
    },
    hall: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hall',
      required: true,
    },
    row: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    seatNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    seatCode: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ['available', 'selected', 'booked', 'blocked'],
      default: 'available',
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    bookedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    bookedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

seatSchema.index({ showtime: 1, seatCode: 1 }, { unique: true });
seatSchema.index({ showtime: 1, row: 1, seatNumber: 1 }, { unique: true });

seatSchema.pre('save', async function () {
  if (this.isNew || this.isModified('row') || this.isModified('seatNumber')) {
    const row = (this.row || '').toString().trim().toUpperCase();
    this.row = row;
    this.seatCode = `${row}${this.seatNumber}`;
  }
});

module.exports = mongoose.model('Seat', seatSchema);

