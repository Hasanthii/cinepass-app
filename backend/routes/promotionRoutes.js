
const express = require('express');
const router = express.Router();
const {
  createPromotion,
  getAllPromotions,
  getFeaturedPromotions,
  getPromotionById,
  validatePromoCode,
  applyPromoCode,
  updatePromotion,
  togglePromotion,
  deletePromotion,
  getPromotionStats
} = require('../controllers/promotionController');
const { verifyToken, isAdmin } = require('../middleware/authMiddleware');

// Public routes
router.get('/featured', getFeaturedPromotions);
router.post('/validate', verifyToken, validatePromoCode); // public but requires login to validate for user

// Protected routes (User)
router.post('/apply', verifyToken, applyPromoCode);

// Admin only routes
router.get('/stats', verifyToken, isAdmin, getPromotionStats);
router.get('/', verifyToken, getAllPromotions); // Admin gets all, can be modified in controller if we want users to see it too, wait, requirement says "Admin: gets all promotions including inactive, User: gets only active and non-expired promotions". Since GET /api/promotions is used by both, we should just use verifyToken. Controller checks role.
router.get('/:id', verifyToken, getPromotionById);
router.post('/', verifyToken, isAdmin, createPromotion);
router.put('/:id', verifyToken, isAdmin, updatePromotion);
router.put('/:id/toggle', verifyToken, isAdmin, togglePromotion);
router.delete('/:id', verifyToken, isAdmin, deletePromotion);

module.exports = router;
