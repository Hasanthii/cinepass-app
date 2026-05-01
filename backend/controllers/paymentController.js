const Payment = require('../models/Payment');
const Booking = require('../models/Booking');

// @desc    Process payment (Simulated)
// @route   POST /api/payments/process
// @access  Private
const processPayment = async (req, res) => {
  try {
    const { bookingId, paymentMethod, amount, cardLastFour, cardBrand } = req.body;

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const payment = new Payment({
      booking: bookingId,
      user: req.user._id,
      amount,
      paymentMethod,
      cardLastFour,
      cardBrand
    });

    // Simulate payment processing (90% success rate)
    const isSuccess = Math.random() > 0.1;

    if (isSuccess) {
      payment.paymentStatus = 'completed';
      payment.transactionId = 'TXN' + Math.random().toString(36).substr(2, 9).toUpperCase();
      payment.processedAt = Date.now();

      // Update booking
      booking.paymentStatus = 'paid';
      booking.bookingStatus = 'confirmed';
      booking.confirmedAt = Date.now();
      booking.paymentId = payment.transactionId;
      await booking.save();

      await payment.save();
      res.status(200).json({ success: true, message: 'Payment successful', data: payment });
    } else {
      payment.paymentStatus = 'failed';
      payment.failureReason = 'Payment declined';
      await payment.save();
      res.status(400).json({ success: false, message: 'Payment failed, try again', data: payment });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get payment by booking ID
// @route   GET /api/payments/booking/:bookingId
// @access  Private
const getPaymentByBooking = async (req, res) => {
  try {
    const payment = await Payment.findOne({ booking: req.params.bookingId }).populate('booking');
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment record not found' });
    }
    res.status(200).json({ success: true, data: payment });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all payments (Admin only)
// @route   GET /api/payments
// @access  Private/Admin
const getAllPayments = async (req, res) => {
  try {
    const { paymentStatus } = req.query;
    let query = {};
    if (paymentStatus) query.paymentStatus = paymentStatus;

    const payments = await Payment.find(query)
      .populate('booking')
      .populate('user', 'name email')
      .sort('-createdAt');

    res.status(200).json({ success: true, count: payments.length, data: payments });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Refund payment (Admin only)
// @route   POST /api/payments/refund/:paymentId
// @access  Private/Admin
const refundPayment = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id || req.params.paymentId);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment record not found' });
    }

    if (payment.paymentStatus !== 'completed') {
      return res.status(400).json({ success: false, message: 'Only completed payments can be refunded' });
    }

    payment.paymentStatus = 'refunded';
    payment.refundedAt = Date.now();
    payment.refundAmount = payment.amount;

    // Update booking
    const booking = await Booking.findById(payment.booking);
    if (booking) {
      booking.paymentStatus = 'refunded';
      await booking.save();
    }

    await payment.save();
    res.status(200).json({ success: true, message: 'Payment refunded successfully', data: payment });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get payment by ID
// @route   GET /api/payments/:id
// @access  Private
const getPaymentById = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment not found' });
    }
    res.status(200).json({ success: true, data: payment });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  processPayment,
  getPaymentByBooking,
  getAllPayments,
  refundPayment,
  getPaymentById
};
