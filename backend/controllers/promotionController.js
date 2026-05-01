const Promotion = require('../models/Promotion');

exports.createPromotion = async (req, res) => {
  try {
    const { title, description, type, discountValue, promoCode, validFrom, validUntil } = req.body;
    
    // Check if promoCode already exists
    if (promoCode) {
      const existing = await Promotion.findOne({ promoCode: { $regex: new RegExp(`^${promoCode}$`, 'i') } });
      if (existing) {
        return res.status(400).json({ success: false, message: 'Promo code already exists' });
      }
    }

    const promotion = new Promotion({
      ...req.body,
      createdBy: req.user.id
    });

    await promotion.save();
    res.status(201).json({ success: true, message: 'Promotion created successfully', data: promotion });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getAllPromotions = async (req, res) => {
  try {
    const query = {};
    if (req.user && req.user.role === 'admin') {
      // Admin gets all
    } else {
      // User gets active and non-expired
      query.isActive = true;
      query.validUntil = { $gte: new Date() };
    }

    if (req.query.isFeatured) query.isFeatured = req.query.isFeatured === 'true';
    if (req.query.isActive && req.user && req.user.role === 'admin') query.isActive = req.query.isActive === 'true';

    const promotions = await Promotion.find(query).sort({ isFeatured: -1, createdAt: -1 });
    res.status(200).json({ success: true, count: promotions.length, data: promotions });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getFeaturedPromotions = async (req, res) => {
  try {
    const promotions = await Promotion.find({
      isFeatured: true,
      isActive: true,
      validUntil: { $gte: new Date() }
    }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: promotions });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getPromotionById = async (req, res) => {
  try {
    const promotion = await Promotion.findById(req.params.id);
    if (!promotion) {
      return res.status(404).json({ success: false, message: 'Promotion not found' });
    }
    res.status(200).json({ success: true, data: promotion });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.validatePromoCode = async (req, res) => {
  try {
    const { promoCode, userId, ticketCount, totalAmount } = req.body;
    
    const promotion = await Promotion.findOne({ promoCode: promoCode.toUpperCase() });
    
    if (!promotion) return res.status(404).json({ success: false, message: 'Promo code not found' });
    if (!promotion.isActive) return res.status(400).json({ success: false, message: 'Promo code is inactive' });
    if (new Date(promotion.validUntil) < new Date()) return res.status(400).json({ success: false, message: 'Promo code has expired' });
    if (promotion.usageLimit !== null && promotion.usageCount >= promotion.usageLimit) return res.status(400).json({ success: false, message: 'Usage limit reached' });
    if (promotion.usedBy.includes(userId)) return res.status(400).json({ success: false, message: 'You have already used this promo code' });
    if (ticketCount < promotion.minTickets) return res.status(400).json({ success: false, message: `Minimum ${promotion.minTickets} tickets required` });

    let discountAmount = 0;
    if (promotion.type === 'percentage') {
      discountAmount = (totalAmount * promotion.discountValue) / 100;
      if (promotion.maxDiscount !== null && discountAmount > promotion.maxDiscount) {
        discountAmount = promotion.maxDiscount;
      }
    } else if (promotion.type === 'fixed') {
      discountAmount = promotion.discountValue <= totalAmount ? promotion.discountValue : totalAmount;
    }

    res.status(200).json({
      success: true,
      message: 'Promo code applied!',
      data: {
        promotion,
        discountAmount,
        finalAmount: totalAmount - discountAmount
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.applyPromoCode = async (req, res) => {
  try {
    const { promoCode, userId } = req.body;
    const promotion = await Promotion.findOne({ promoCode: promoCode.toUpperCase() });
    
    if (!promotion) return res.status(404).json({ success: false, message: 'Promo code not found' });
    
    promotion.usageCount += 1;
    promotion.usedBy.push(userId);
    await promotion.save();

    res.status(200).json({ success: true, message: 'Promo code used successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updatePromotion = async (req, res) => {
  try {
    const promotion = await Promotion.findById(req.params.id);
    if (!promotion) return res.status(404).json({ success: false, message: 'Promotion not found' });

    if (promotion.usageCount > 0 && req.body.promoCode && req.body.promoCode !== promotion.promoCode) {
      return res.status(400).json({ success: false, message: 'Cannot change promo code after it has been used' });
    }

    const updatedPromotion = await Promotion.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    res.status(200).json({ success: true, message: 'Promotion updated successfully', data: updatedPromotion });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.togglePromotion = async (req, res) => {
  try {
    const promotion = await Promotion.findById(req.params.id);
    if (!promotion) return res.status(404).json({ success: false, message: 'Promotion not found' });

    promotion.isActive = !promotion.isActive;
    await promotion.save();
    res.status(200).json({ success: true, message: 'Promotion toggled successfully', data: promotion });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deletePromotion = async (req, res) => {
  try {
    const promotion = await Promotion.findById(req.params.id);
    if (!promotion) return res.status(404).json({ success: false, message: 'Promotion not found' });

    if (promotion.usageCount > 0) {
      return res.status(400).json({ success: false, message: 'Cannot delete a used promotion' });
    }

    await promotion.deleteOne();
    res.status(200).json({ success: true, message: 'Promotion deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getPromotionStats = async (req, res) => {
  try {
    const totalPromotions = await Promotion.countDocuments();
    const activePromotions = await Promotion.countDocuments({ isActive: true });
    const expiredPromotions = await Promotion.countDocuments({ validUntil: { $lt: new Date() } });
    const featuredCount = await Promotion.countDocuments({ isFeatured: true });
    
    const allPromotions = await Promotion.find({}, 'usageCount title');
    const totalUsages = allPromotions.reduce((acc, curr) => acc + curr.usageCount, 0);
    
    const mostUsed = [...allPromotions].sort((a, b) => b.usageCount - a.usageCount)[0];

    res.status(200).json({
      success: true,
      data: {
        totalPromotions,
        activePromotions,
        expiredPromotions,
        totalUsages,
        mostUsedPromo: mostUsed ? { title: mostUsed.title, usageCount: mostUsed.usageCount } : null,
        featuredCount
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
