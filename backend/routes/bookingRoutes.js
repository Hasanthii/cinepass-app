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
  deleteBooking
} = require('../controllers/bookingController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

router.route('/')
  .get(protect, adminOnly, getAllBookings)
  .post(protect, createBooking);

router.get('/my', protect, getMyBookings);
router.get('/number/:bookingNumber', protect, getBookingByNumber);

router.route('/:id')
  .get(protect, getBookingById)
  .delete(protect, adminOnly, deleteBooking);

router.put('/:id/status', protect, adminOnly, updateBookingStatus);
router.put('/:id/payment', protect, adminOnly, updatePaymentStatus);
router.put('/:id/cancel', protect, cancelBooking);

module.exports = router;
