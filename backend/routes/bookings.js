const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Booking = require('../models/Booking');

// Middleware to verify JWT token
const verifyToken = (req, res, next) => {
  const token = req.header('Authorization')?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ success: false, message: 'No token provided' });
  }
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch (error) {
    res.status(401).json({ success: false, message: 'Invalid token' });
  }
};

// CREATE booking
router.post('/', verifyToken, async (req, res) => {
  try {
    const { movieTitle, theatreLocation, totalPrice, showDate } = req.body;

    const booking = new Booking({
      userId: req.userId,
      movieTitle,
      theatreLocation,
      totalPrice,
      showDate,
      paymentStatus: 'pending',
      bookingStatus: 'active'
    });

    await booking.save();
    res.status(201).json({ success: true, booking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// READ all bookings for user
router.get('/', verifyToken, async (req, res) => {
  try {
    const bookings = await Booking.find({ userId: req.userId });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// READ single booking
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }
    res.json(booking);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// UPDATE booking
router.put('/:id', verifyToken, async (req, res) => {
  try {
    const { movieTitle, theatreLocation, totalPrice, showDate } = req.body;
    
    const booking = await Booking.findByIdAndUpdate(
      req.params.id,
      { movieTitle, theatreLocation, totalPrice, showDate },
      { new: true }
    );
    
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }
    
    res.json({ success: true, booking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE booking
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const booking = await Booking.findByIdAndDelete(req.params.id);
    
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }
    
    res.json({ success: true, message: 'Booking deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
