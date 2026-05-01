const mongoose = require('mongoose');

const promotionSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  type: {
    type: String,
    required: true,
    enum: ['percentage', 'fixed', 'combo', 'freebie']
  },
  discountValue: {
    type: Number,
    required: true
  },
  promoCode: {
    type: String,
    unique: true,
    uppercase: true,
    sparse: true // added sparse since some might not have promo codes or it's just good practice
  },
  badge: {
    type: String
  },
  badgeColor: {
    type: String,
    default: '#e50914'
  },
  bannerImage: {
    type: String
  },
  isFeatured: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  applicableTo: {
    type: String,
    enum: ['all', 'imax', 'premium', 'standard', 'first_show'],
    default: 'all'
  },
  minTickets: {
    type: Number,
    default: 1
  },
  maxDiscount: {
    type: Number,
    default: null
  },
  usageLimit: {
    type: Number,
    default: null
  },
  usageCount: {
    type: Number,
    default: 0
  },
  usedBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  validFrom: {
    type: Date,
    required: true
  },
  validUntil: {
    type: Date,
    required: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

promotionSchema.virtual('isExpired').get(function() {
  return this.validUntil < new Date();
});

promotionSchema.virtual('isValid').get(function() {
  const isNotExpired = !this.isExpired;
  const underLimit = this.usageLimit === null || this.usageCount < this.usageLimit;
  return this.isActive && isNotExpired && underLimit;
});

promotionSchema.virtual('remainingUses').get(function() {
  if (this.usageLimit === null) return null;
  return this.usageLimit - this.usageCount;
});

promotionSchema.pre('save', async function () {
  if (this.promoCode) {
    this.promoCode = this.promoCode.toUpperCase().trim();
  }
  if (this.title) this.title = this.title.trim();
  if (this.description) this.description = this.description.trim();
  if (this.badge) this.badge = this.badge.trim();
  if (this.bannerImage) this.bannerImage = this.bannerImage.trim();
  next();
});

module.exports = mongoose.model('Promotion', promotionSchema);
