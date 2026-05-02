const mongoose = require('mongoose');

const hallSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  type: {
    type: String,
    enum: ['IMAX', 'Premium', 'Standard'],
    required: true,
  },
  capacity: {
    type: Number,
    required: true,
    min: 1,
  },
  availableSeats: {
    type: Number,
  },
  pricePerSeat: {
    type: Number,
    required: true,
    min: 0,
  },
  features: {
    type: [String],
    default: [],
  },
  amenities: {
    type: [String],
    default: [],
  },
  bannerUrl: {
    type: String,
    default: '',
  },
  projection: {
    type: String,
    default: '',
  },
  sound: {
    type: String,
    default: '',
  },
  isActive: {
    type: Boolean,
    default: true,
  },
}, { timestamps: true });

hallSchema.pre('save', async function () {
  if (this.isNew || this.isModified('capacity')) {
    this.availableSeats = this.capacity;
  }
});

hallSchema.pre('findOneAndUpdate', async function () {
  const update = this.getUpdate() || {};
  const $set = update.$set || update;
  if (typeof $set.capacity === 'number') {
    if (update.$set) update.$set.availableSeats = $set.capacity;
    else update.availableSeats = $set.capacity;
  }
});

module.exports = mongoose.model('Hall', hallSchema);
