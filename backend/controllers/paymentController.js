const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const Seat = require('../models/Seat');
const Showtime = require('../models/Showtime');

// CREATE: processPayment - POST /api/payments/process
exports.processPayment = async (req, res) => {
  try {
    const { bookingId, paymentMethod, amount, cardLastFour, cardBrand } = req.body;
    const userId = req.user.id;

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    // Create Payment document
    const payment = new Payment({
      booking: bookingId,
      user: userId,
      amount,
      paymentMethod,
      cardLastFour,
      cardBrand,
    });

    // Simulate payment processing (90% success rate)
    const isSuccess = Math.random() > 0.1;

    if (isSuccess) {
      payment.paymentStatus = 'completed';
      payment.transactionId = 'TXN' + Math.random().toString(36).substr(2, 9).toUpperCase();
      payment.processedAt = new Date();

      // Update booking status
      booking.paymentStatus = 'paid';
      booking.bookingStatus = 'confirmed';
      booking.confirmedAt = new Date();
      booking.paymentId = payment.transactionId;
      booking.paymentMethod = paymentMethod;
      await booking.save();

      await payment.save();

      res.status(200).json({
        success: true,
        message: 'Payment processed successfully',
        data: payment,
      });
    } else {
      payment.paymentStatus = 'failed';
      payment.failureReason = 'Payment declined';
      await payment.save();

      res.status(400).json({
        success: false,
        message: 'Payment failed: ' + payment.failureReason,
        data: payment,
      });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// READ: getPaymentByBooking - GET /api/payments/booking/:bookingId
exports.getPaymentByBooking = async (req, res) => {
  try {
    const payment = await Payment.findOne({ booking: req.params.bookingId })
      .populate('booking')
      .populate('user', 'name email');

    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment record not found' });
    }

    res.status(200).json({
      success: true,
      data: payment,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// READ: getAllPayments - GET /api/payments (Admin only)
exports.getAllPayments = async (req, res) => {
  try {
    const { paymentStatus } = req.query;
    const filter = {};
    if (paymentStatus) filter.paymentStatus = paymentStatus;

    const payments = await Payment.find(filter)
      .populate({
        path: 'booking',
        populate: [
          { path: 'movie', select: 'title' },
          { path: 'showtime', select: 'date startTime' }
        ]
      })
      .populate('user', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: payments.length,
      data: payments,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// UPDATE: refundPayment - POST /api/payments/refund/:paymentId (Admin)
exports.refundPayment = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.paymentId);

    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment record not found' });
    }

    if (payment.paymentStatus !== 'completed') {
      return res.status(400).json({ success: false, message: 'Only completed payments can be refunded' });
    }

    const booking = await Booking.findById(payment.booking);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const shouldReleaseSeats = ['pending', 'confirmed'].includes(booking.bookingStatus);

    payment.paymentStatus = 'refunded';
    payment.refundedAt = new Date();
    payment.refundAmount = payment.amount;
    await payment.save();

    booking.paymentStatus = 'refunded';
    booking.bookingStatus = 'cancelled';
    booking.cancelledAt = new Date();
    await booking.save();

    if (shouldReleaseSeats) {
      await Seat.updateMany(
        { _id: { $in: booking.seats } },
        { $set: { status: 'available', bookedBy: null, bookedAt: null } }
      );
      await Showtime.findByIdAndUpdate(booking.showtime, {
        $inc: { bookedSeats: -booking.numberOfSeats },
      });
    }

    res.status(200).json({
      success: true,
      message: 'Payment refunded successfully',
      data: payment,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// READ: getPaymentById - GET /api/payments/:id
exports.getPaymentById = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id)
      .populate('booking')
      .populate('user', 'name email');

    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment record not found' });
    }

    res.status(200).json({
      success: true,
      data: payment,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
