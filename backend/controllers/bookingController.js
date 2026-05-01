const Booking = require('../models/Booking');
const Seat = require('../models/Seat');

// @desc    Create new booking
// @route   POST /api/bookings
// @access  Private
const createBooking = async (req, res) => {
  try {
    const { movieId, showtimeId, hallId, seatIds, pricePerSeat, paymentMethod } = req.body;

    // Check if seats are available
    const seats = await Seat.find({ _id: { $in: seatIds } });
    const unavailableSeats = seats.filter(seat => seat.status !== 'available');

    if (unavailableSeats.length > 0) {
      return res.status(400).json({ success: false, message: 'One or more seats are already booked' });
    }

    const totalAmount = seatIds.length * pricePerSeat;
    const seatCodes = seats.map(s => s.code);

    const booking = new Booking({
      user: req.user._id,
      movie: movieId,
      showtime: showtimeId,
      hall: hallId,
      seats: seatIds,
      seatCodes,
      totalAmount,
      numberOfSeats: seatIds.length,
      pricePerSeat,
      paymentMethod
    });

    // Update seat status
    await Seat.updateMany(
      { _id: { $in: seatIds } },
      { $set: { status: 'booked' } }
    );

    const savedBooking = await booking.save();
    const populatedBooking = await Booking.findById(savedBooking._id)
      .populate('user', 'name email')
      .populate('movie', 'title poster')
      .populate('showtime', 'startTime date')
      .populate('hall', 'name type')
      .populate('seats');

    res.status(201).json({ success: true, data: populatedBooking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all bookings (Admin only)
// @route   GET /api/bookings
// @access  Private/Admin
const getAllBookings = async (req, res) => {
  try {
    const { bookingStatus, paymentStatus, userId, movieId } = req.query;
    let query = {};

    if (bookingStatus) query.bookingStatus = bookingStatus;
    if (paymentStatus) query.paymentStatus = paymentStatus;
    if (userId) query.user = userId;
    if (movieId) query.movie = movieId;

    const bookings = await Booking.find(query)
      .populate('user', 'name email')
      .populate('movie', 'title poster')
      .populate('showtime', 'startTime date')
      .populate('hall', 'name type')
      .populate('seats')
      .sort('-createdAt');

    res.status(200).json({ success: true, count: bookings.length, data: bookings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get logged in user bookings
// @route   GET /api/bookings/my
// @access  Private
const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate('movie', 'title poster')
      .populate('showtime', 'startTime date')
      .populate('hall', 'name type')
      .populate('seats')
      .sort('-createdAt');

    res.status(200).json({ success: true, count: bookings.length, data: bookings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get booking by ID
// @route   GET /api/bookings/:id
// @access  Private
const getBookingById = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('user', 'name email')
      .populate('movie', 'title poster genre duration rating language')
      .populate('showtime', 'startTime date')
      .populate('hall', 'name type')
      .populate('seats');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    // Check if user is owner or admin
    if (booking.user._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to view this booking' });
    }

    res.status(200).json({ success: true, data: booking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get booking by booking number
// @route   GET /api/bookings/number/:bookingNumber
// @access  Private
const getBookingByNumber = async (req, res) => {
  try {
    const booking = await Booking.findOne({ bookingNumber: req.params.bookingNumber })
      .populate('user', 'name email')
      .populate('movie', 'title poster')
      .populate('showtime', 'startTime date')
      .populate('hall', 'name type')
      .populate('seats');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    res.status(200).json({ success: true, data: booking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update booking status (Admin only)
// @route   PUT /api/bookings/:id/status
// @access  Private/Admin
const updateBookingStatus = async (req, res) => {
  try {
    const { bookingStatus } = req.body;
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    // Validation: pending → confirmed, confirmed → completed, pending/confirmed → cancelled
    if (bookingStatus === 'confirmed' && booking.bookingStatus === 'pending') {
      booking.bookingStatus = 'confirmed';
      booking.confirmedAt = Date.now();
    } else if (bookingStatus === 'completed' && booking.bookingStatus === 'confirmed') {
      booking.bookingStatus = 'completed';
    } else if (bookingStatus === 'cancelled' && (booking.bookingStatus === 'pending' || booking.bookingStatus === 'confirmed')) {
      booking.bookingStatus = 'cancelled';
      booking.cancelledAt = Date.now();
      // Release seats
      await Seat.updateMany(
        { _id: { $in: booking.seats } },
        { $set: { status: 'available' } }
      );
    } else {
      return res.status(400).json({ success: false, message: 'Invalid status transition' });
    }

    await booking.save();
    res.status(200).json({ success: true, message: 'Booking status updated', data: booking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update payment status
// @route   PUT /api/bookings/:id/payment
// @access  Private/Admin
const updatePaymentStatus = async (req, res) => {
  try {
    const { paymentStatus, paymentId } = req.body;
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    booking.paymentStatus = paymentStatus;
    if (paymentId) booking.paymentId = paymentId;

    if (paymentStatus === 'paid') {
      booking.bookingStatus = 'confirmed';
      booking.confirmedAt = Date.now();
    }

    await booking.save();
    res.status(200).json({ success: true, message: 'Payment status updated', data: booking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Cancel booking (User)
// @route   PUT /api/bookings/:id/cancel
// @access  Private
const cancelBooking = async (req, res) => {
  try {
    const { cancellationReason } = req.body;
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (booking.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to cancel this booking' });
    }

    if (booking.bookingStatus !== 'pending' && booking.bookingStatus !== 'confirmed') {
      return res.status(400).json({ success: false, message: 'Only pending or confirmed bookings can be cancelled' });
    }

    booking.bookingStatus = 'cancelled';
    booking.cancelledAt = Date.now();
    booking.cancellationReason = cancellationReason;

    if (booking.paymentStatus === 'paid') {
      booking.paymentStatus = 'refunded';
    }

    // Release seats
    await Seat.updateMany(
      { _id: { $in: booking.seats } },
      { $set: { status: 'available' } }
    );

    await booking.save();
    res.status(200).json({ success: true, message: 'Booking cancelled successfully', data: booking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete booking (Admin)
// @route   DELETE /api/bookings/:id
// @access  Private/Admin
const deleteBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (booking.bookingStatus === 'confirmed' || booking.bookingStatus === 'completed') {
      return res.status(400).json({ success: false, message: 'Cannot delete confirmed or completed bookings' });
    }

    if (booking.bookingStatus === 'pending') {
      // Release seats
      await Seat.updateMany(
        { _id: { $in: booking.seats } },
        { $set: { status: 'available' } }
      );
    }

    await Booking.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Booking deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  createBooking,
  getAllBookings,
  getMyBookings,
  getBookingById,
  getBookingByNumber,
  updateBookingStatus,
  updatePaymentStatus,
  cancelBooking,
  deleteBooking
};
