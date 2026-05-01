const express = require('express');
const router = express.Router();

const {
  generateSeats,
  getSeatsByShowtime,
  getSeatById,
  updateSeatStatus,
  bookSeats,
  resetSeats,
  deleteSeatsByShowtime,
} = require('../controllers/seatController');

const { verifyToken, isAdmin } = require('../middleware/authMiddleware');

// Public read
router.get('/showtime/:showtimeId', getSeatsByShowtime);
router.get('/:id', getSeatById);

// Booking (authenticated)
router.post('/book', verifyToken, bookSeats);

// Admin actions
router.post('/generate', verifyToken, isAdmin, generateSeats);
router.put('/showtime/:showtimeId/reset', verifyToken, isAdmin, resetSeats);
router.delete('/showtime/:showtimeId', verifyToken, isAdmin, deleteSeatsByShowtime);

// Status update (authenticated; useful for ops)
router.put('/:id/status', verifyToken, updateSeatStatus);

module.exports = router;

