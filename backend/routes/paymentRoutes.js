const express = require('express');
const router = express.Router();
const {
  processPayment,
  getPaymentByBooking,
  getAllPayments,
  refundPayment,
  getPaymentById,
} = require('../controllers/paymentController');
const { verifyToken: protect, isAdmin: adminOnly } = require('../middleware/authMiddleware');

router.post('/process', protect, processPayment);
router.post('/refund/:paymentId', protect, adminOnly, refundPayment);
router.get('/', protect, adminOnly, getAllPayments);
router.get('/booking/:bookingId', protect, getPaymentByBooking);
router.get('/:id', protect, getPaymentById);

module.exports = router;
