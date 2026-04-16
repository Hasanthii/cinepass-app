const express = require('express');
const router = express.Router();
const {
  createMovie,
  getAllMovies,
  getMovieById,
  updateMovie,
  deleteMovie
} = require('../controllers/movieController');

const { verifyToken, isAdmin } = require('../middleware/authMiddleware');

router.get('/', getAllMovies);
router.get('/:id', getMovieById);

// Protected admin routes
router.post('/', verifyToken, isAdmin, createMovie);
router.put('/:id', verifyToken, isAdmin, updateMovie);
router.delete('/:id', verifyToken, isAdmin, deleteMovie);

module.exports = router;