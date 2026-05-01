const express = require('express');
const router = express.Router();
const {
  createBooking,
  getAllBookings,
  getMyBookings,
  getBookingById,
  getBookingByNumber,
  updateBookingStatus,
  updatePaymentStatus,
  cancelBooking,
  deleteBooking,
} = require('../controllers/bookingController');
const { verifyToken: protect, isAdmin: adminOnly } = require('../middleware/authMiddleware');

router.get('/', protect, adminOnly, getAllBookings);
router.get('/my', protect, getMyBookings);
router.get('/number/:bookingNumber', protect, getBookingByNumber);
router.get('/:id', protect, getBookingById);
router.post('/', protect, createBooking);
router.put('/:id/status', protect, adminOnly, updateBookingStatus);
router.put('/:id/payment', protect, adminOnly, updatePaymentStatus);
router.put('/:id/cancel', protect, cancelBooking);
router.delete('/:id', protect, adminOnly, deleteBooking);

module.exports = router;
