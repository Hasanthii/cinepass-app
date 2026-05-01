const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Booking = require('../models/Booking');

// Middleware to verify JWT token
const verifyToken = (req, res, next) => {
  const token = req.header('Authorization')?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ message: 'No token provided' });
  }
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Invalid token' });
  }
};

// PAYMENT CONFIGURATION
const CANCELLATION_CHARGES = {
  sameDay: 0.50,
  oneDayBefore: 0.25,
  twoDaysPlus: 0.10,
};

const PAYMENT_GATEWAYS = {
  razorpay: { enabled: true, fee: 0.02 },
  stripe: { enabled: true, fee: 0.029 },
  paypal: { enabled: true, fee: 0.034 },
  card: { enabled: true, fee: 0.025 }
};

// CREATE PAYMENT ORDER
router.post('/create-order', verifyToken, async (req, res) => {
  try {
    const { bookingId, paymentGateway } = req.body;

    if (!bookingId || !paymentGateway) {
      return res.status(400).json({ message: 'Booking ID and payment gateway required' });
    }

    if (!PAYMENT_GATEWAYS[paymentGateway]?.enabled) {
      return res.status(400).json({ message: 'Payment gateway not supported' });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const gateway = PAYMENT_GATEWAYS[paymentGateway];
    const transactionFee = Math.ceil(booking.totalPrice * gateway.fee * 100) / 100;
    const totalAmount = booking.totalPrice + transactionFee;

    const orderId = `ORD_${Date.now()}`;

    res.json({
      success: true,
      orderId,
      paymentGateway,
      amount: booking.totalPrice,
      fees: transactionFee,
      totalAmount,
      message: 'Payment order created'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// VERIFY PAYMENT
router.post('/verify-payment', verifyToken, async (req, res) => {
  try {
    const { bookingId, orderId, paymentId, status } = req.body;

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (status === 'success') {
      booking.paymentStatus = 'completed';
      booking.paymentId = paymentId;
      booking.transactionId = orderId;
      booking.paymentDate = new Date();
    } else {
      booking.paymentStatus = 'failed';
    }

    await booking.save();

    res.json({
      success: true,
      message: 'Payment verified',
      booking
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// CALCULATE CANCELLATION
router.post('/calculate-cancellation', verifyToken, async (req, res) => {
  try {
    const { bookingId } = req.body;

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const showDate = new Date(booking.showDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const daysUntilShow = Math.ceil((showDate - today) / (1000 * 60 * 60 * 24));

    let chargePercentage = 0;
    if (daysUntilShow === 0) {
      chargePercentage = CANCELLATION_CHARGES.sameDay;
    } else if (daysUntilShow === 1) {
      chargePercentage = CANCELLATION_CHARGES.oneDayBefore;
    } else if (daysUntilShow >= 2) {
      chargePercentage = CANCELLATION_CHARGES.twoDaysPlus;
    }

    const cancellationCharge = Math.ceil(booking.totalPrice * chargePercentage * 100) / 100;
    const refundAmount = booking.totalPrice - cancellationCharge;

    res.json({
      success: true,
      daysUntilShow,
      chargePercentage,
      cancellationCharge,
      refundAmount
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// CANCEL BOOKING
router.post('/cancel-booking', verifyToken, async (req, res) => {
  try {
    const { bookingId, cancellationReason } = req.body;

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const showDate = new Date(booking.showDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const daysUntilShow = Math.ceil((showDate - today) / (1000 * 60 * 60 * 24));

    let chargePercentage = 0;
    if (daysUntilShow === 0) {
      chargePercentage = CANCELLATION_CHARGES.sameDay;
    } else if (daysUntilShow === 1) {
      chargePercentage = CANCELLATION_CHARGES.oneDayBefore;
    } else if (daysUntilShow >= 2) {
      chargePercentage = CANCELLATION_CHARGES.twoDaysPlus;
    }

    const cancellationCharge = Math.ceil(booking.totalPrice * chargePercentage * 100) / 100;
    const refundAmount = booking.totalPrice - cancellationCharge;

    booking.bookingStatus = 'cancelled';
    booking.cancellationRequested = true;
    booking.cancellationReason = cancellationReason;
    booking.cancellationCharge = cancellationCharge;
    booking.refundAmount = refundAmount;
    booking.cancellationDate = new Date();

    await booking.save();

    res.json({
      success: true,
      message: 'Cancellation request submitted',
      booking: {
        id: booking._id,
        movieTitle: booking.movieTitle,
        totalPrice: booking.totalPrice,
        cancellationCharge,
        refundAmount,
        bookingStatus: booking.bookingStatus
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET PAYMENT GATEWAYS
router.get('/gateways', (req, res) => {
  const gateways = Object.entries(PAYMENT_GATEWAYS)
    .filter(([_, data]) => data.enabled)
    .map(([name, data]) => ({
      name,
      fee: `${data.fee * 100}%`,
    }));

  res.json({ gateways });
});

module.exports = router;
