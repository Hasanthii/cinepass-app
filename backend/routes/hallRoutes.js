const express = require('express');
const router = express.Router();

const {
  createHall,
  getAllHalls,
  getHallById,
  updateHall,
  deleteHall,
  getHallsByType,
} = require('../controllers/hallController');

const { verifyToken, isAdmin } = require('../middleware/authMiddleware');

router.get('/', getAllHalls);
router.get('/type/:type', getHallsByType);
router.get('/:id', getHallById);

// Protected admin routes
router.post('/', verifyToken, isAdmin, createHall);
router.put('/:id', verifyToken, isAdmin, updateHall);
router.delete('/:id', verifyToken, isAdmin, deleteHall);

module.exports = router;
