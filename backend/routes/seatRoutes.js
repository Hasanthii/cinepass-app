const express = require('express');
const router = express.Router();

const {
  generateSeats,
  getSeatsByShowtime,
  getSeatById,
  updateSeat,
  bookSeats,
  resetSeats,
  deleteSeatsByShowtime,
  deleteSeat,
} = require('../controllers/seatController');

const { verifyToken, isAdmin } = require('../middleware/authMiddleware');

// Public read
router.get('/showtime/:showtimeId', getSeatsByShowtime);
router.get('/:id', getSeatById);

// Booking (authenticated)
router.post('/book', verifyToken, bookSeats);

// Admin actions
router.post('/generate', verifyToken, isAdmin, generateSeats);
router.post('/custom', verifyToken, isAdmin, require('../controllers/seatController').createCustomSeat);
router.put('/showtime/:showtimeId/reset', verifyToken, isAdmin, resetSeats);
router.delete('/showtime/:showtimeId', verifyToken, isAdmin, deleteSeatsByShowtime);
router.put('/showtime/:showtimeId/row-price', verifyToken, isAdmin, require('../controllers/seatController').updateRowPrice);

// Status update (authenticated; useful for ops)
router.put('/:id', verifyToken, updateSeat);

// Single seat delete
router.delete('/:id', verifyToken, isAdmin, deleteSeat);

module.exports = router;

