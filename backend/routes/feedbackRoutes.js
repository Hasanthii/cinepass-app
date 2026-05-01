const express = require('express');
const router = express.Router();
const {
  createFeedback,
  getAllFeedback,
  getMyFeedback,
  getFeedbackById,
  getFeedbackByMovie,
  getFeedbackStats,
  updateFeedback,
  updateFeedbackStatus,
  addAdminReply,
  markHelpful,
  reportFeedback,
  deleteFeedback
} = require('../controllers/feedbackController');
const { verifyToken, isAdmin } = require('../middleware/authMiddleware');

// Public route
router.get('/movie/:movieId', getFeedbackByMovie);

// Admin only routes
router.get('/stats', verifyToken, isAdmin, getFeedbackStats);
router.get('/', verifyToken, isAdmin, getAllFeedback);

// Protected routes (user)
router.get('/my', verifyToken, getMyFeedback);
router.post('/', verifyToken, createFeedback);
router.get('/:id', verifyToken, getFeedbackById);
router.put('/:id', verifyToken, updateFeedback);
router.put('/:id/helpful', verifyToken, markHelpful);
router.put('/:id/report', verifyToken, reportFeedback);
router.delete('/:id', verifyToken, deleteFeedback);

// Admin only routes for ID
router.put('/:id/status', verifyToken, isAdmin, updateFeedbackStatus);
router.put('/:id/reply', verifyToken, isAdmin, addAdminReply);

module.exports = router;
