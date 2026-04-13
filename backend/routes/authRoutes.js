const express = require('express');
const router = express.Router();
const { register, login } = require('../controllers/authController');

// Support both /signup and /register for compatibility
router.post('/signup', register);
router.post('/register', register);
router.post('/login', login);

module.exports = router;