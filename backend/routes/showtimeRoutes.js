const express = require('express');
const router = express.Router();

const {
  createShowtime,
  getAllShowtimes,
  getShowtimeById,
  getShowtimesByHall,
  getShowtimesByMovie,
  updateShowtime,
  deleteShowtime,
} = require('../controllers/showtimeController');

const { verifyToken, isAdmin } = require('../middleware/authMiddleware');

router.get('/', getAllShowtimes);
router.get('/hall/:hallId', getShowtimesByHall);
router.get('/movie/:movieId', getShowtimesByMovie);
router.get('/:id', getShowtimeById);

// Protected admin routes
router.post('/', verifyToken, isAdmin, createShowtime);
router.put('/:id', verifyToken, isAdmin, updateShowtime);
router.delete('/:id', verifyToken, isAdmin, deleteShowtime);

module.exports = router;
