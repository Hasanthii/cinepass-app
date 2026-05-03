const Booking = require('../models/Booking');
const Seat = require('../models/Seat');
const Movie = require('../models/Movie');
const Showtime = require('../models/Showtime');
const Hall = require('../models/Hall');
const Promotion = require('../models/Promotion');

// CREATE: createBooking - POST /api/bookings
exports.createBooking = async (req, res) => {
  console.log('--- Create Booking Request ---');
  console.log('Body:', JSON.stringify(req.body, null, 2));
  console.log('User:', req.user?.id);
  try {
    const { movieId, showtimeId, hallId, seatIds, pricePerSeat, discountAmount = 0, appliedPromo = null } = req.body;
    const userId = req.user.id;

    if (!seatIds || seatIds.length === 0) {
      return res.status(400).json({ success: false, message: 'Please select at least one seat.' });
    }

    // Robust Seat Locking: Atomic Update to prevent race conditions
    const updateResult = await Seat.updateMany(
      { _id: { $in: seatIds }, status: { $ne: 'booked' } },
      { $set: { status: 'booked', bookedBy: userId, bookedAt: new Date() } }
    );

    if (updateResult.modifiedCount !== seatIds.length) {
      // Rollback: Revert any seats that we managed to book in this partial update
      await Seat.updateMany(
        { _id: { $in: seatIds }, bookedBy: userId },
        { $set: { status: 'available', bookedBy: null, bookedAt: null } }
      );
      return res.status(400).json({
        success: false,
        message: 'One or more selected seats were booked by someone else. Please try again.',
      });
    }

    // Get seat codes
    const seatDocs = await Seat.find({ _id: { $in: seatIds } });
    const seatCodes = seatDocs.map((s) => s.seatCode);

    const totalAmount = (seatIds.length * pricePerSeat) - discountAmount;
    const numberOfSeats = seatIds.length;

    // Create booking
    const booking = new Booking({
      user: userId,
      movie: movieId,
      showtime: showtimeId,
      hall: hallId,
      seats: seatIds,
      seatCodes,
      totalAmount,
      numberOfSeats,
      pricePerSeat,
      bookingStatus: 'pending',
      paymentStatus: 'pending',
      discountAmount,
      appliedPromo,
    });

    await booking.save();

    // Update showtime bookedSeats count
    await Showtime.findByIdAndUpdate(showtimeId, {
      $inc: { bookedSeats: numberOfSeats },
    });
    
    // Update promotion usage if applicable
    if (appliedPromo) {
      await Promotion.findOneAndUpdate(
        { promoCode: appliedPromo.toUpperCase() },
        { 
          $inc: { usageCount: 1 },
          $push: { usedBy: userId }
        }
      );
    }

    const populatedBooking = await Booking.findById(booking._id)
      .populate('user', 'name email')
      .populate('movie', 'title posterImage genre language rating')
      .populate('showtime', 'date startTime endTime')
      .populate('hall', 'name')
      .populate('seats');

    res.status(201).json({
      success: true,
      data: populatedBooking,
    });
  } catch (error) {
    console.error('Booking Controller Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// READ: getAllBookings - GET /api/bookings (Admin only)
exports.getAllBookings = async (req, res) => {
  try {
    const { bookingStatus, paymentStatus, userId, movieId } = req.query;
    const filter = {};

    if (bookingStatus) filter.bookingStatus = bookingStatus;
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (userId) filter.user = userId;
    if (movieId) filter.movie = movieId;

    const bookings = await Booking.find(filter)
      .populate('user', 'name email')
      .populate('movie', 'title posterImage genre language rating')
      .populate('showtime', 'date startTime endTime')
      .populate('hall', 'name')
      .populate('seats')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: bookings.length,
      data: bookings,
    });
  } catch (error) {
    console.error('Booking Controller Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// READ: getMyBookings - GET /api/bookings/my
exports.getMyBookings = async (req, res) => {
  try {
    const userId = req.user.id;
    const bookings = await Booking.find({ user: userId })
      .populate('user', 'name email')
      .populate('movie', 'title posterImage genre language rating')
      .populate('showtime', 'date startTime endTime')
      .populate('hall', 'name')
      .populate('seats')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: bookings.length,
      data: bookings,
    });
  } catch (error) {
    console.error('Booking Controller Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// READ: getBookingById - GET /api/bookings/:id
exports.getBookingById = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('user', 'name email')
      .populate('movie', 'title posterImage genre language rating')
      .populate('showtime', 'date startTime endTime')
      .populate('hall', 'name')
      .populate('seats');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    // Check permissions
    if (req.user.role !== 'admin' && booking.user._id.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this booking' });
    }

    res.status(200).json({
      success: true,
      data: booking,
    });
  } catch (error) {
    console.error('Booking Controller Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// READ: getBookingByNumber - GET /api/bookings/number/:bookingNumber
exports.getBookingByNumber = async (req, res) => {
  try {
    const booking = await Booking.findOne({ bookingNumber: req.params.bookingNumber })
      .populate('user', 'name email')
      .populate('movie', 'title posterImage genre language rating')
      .populate('showtime', 'date startTime endTime')
      .populate('hall', 'name')
      .populate('seats');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    res.status(200).json({
      success: true,
      data: booking,
    });
  } catch (error) {
    console.error('Booking Controller Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// UPDATE: updateBookingStatus - PUT /api/bookings/:id/status (Admin)
exports.updateBookingStatus = async (req, res) => {
  try {
    const { bookingStatus } = req.body;
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    // Valid transitions logic could be more strict, but implementing basic requested logic
    if (bookingStatus === 'confirmed') {
      booking.confirmedAt = new Date();
    } else if (bookingStatus === 'cancelled') {
      booking.cancelledAt = new Date();
      // Release seats
      await Seat.updateMany(
        { _id: { $in: booking.seats } },
        { $set: { status: 'available', bookedBy: null, bookedAt: null } }
      );
      // Update showtime bookedSeats count
      await Showtime.findByIdAndUpdate(booking.showtime, {
        $inc: { bookedSeats: -booking.numberOfSeats },
      });
    }

    booking.bookingStatus = bookingStatus;
    await booking.save();

    res.status(200).json({
      success: true,
      message: `Booking status updated to ${bookingStatus}`,
      data: booking,
    });
  } catch (error) {
    console.error('Booking Controller Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// UPDATE: updatePaymentStatus - PUT /api/bookings/:id/payment (Admin)
exports.updatePaymentStatus = async (req, res) => {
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
      booking.confirmedAt = new Date();
    }

    await booking.save();

    res.status(200).json({
      success: true,
      message: 'Payment status updated',
      data: booking,
    });
  } catch (error) {
    console.error('Booking Controller Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// UPDATE: cancelBooking - PUT /api/bookings/:id/cancel
exports.cancelBooking = async (req, res) => {
  try {
    const { cancellationReason } = req.body;
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (booking.user.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to cancel this booking' });
    }

    if (!['pending', 'confirmed'].includes(booking.bookingStatus)) {
      return res.status(400).json({ success: false, message: 'Only pending or confirmed bookings can be cancelled' });
    }

    booking.bookingStatus = 'cancelled';
    booking.cancellationReason = cancellationReason;
    booking.cancelledAt = new Date();

    if (booking.paymentStatus === 'paid') {
      booking.paymentStatus = 'refunded';
    }

    await booking.save();

    // Release seats
    await Seat.updateMany(
      { _id: { $in: booking.seats } },
      { $set: { status: 'available', bookedBy: null, bookedAt: null } }
    );

    // Update showtime bookedSeats count
    await Showtime.findByIdAndUpdate(booking.showtime, {
      $inc: { bookedSeats: -booking.numberOfSeats },
    });

    res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully',
      data: booking,
    });
  } catch (error) {
    console.error('Booking Controller Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// DELETE: deleteBooking - DELETE /api/bookings/:id (Admin)
exports.deleteBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (['confirmed', 'completed'].includes(booking.bookingStatus)) {
      return res.status(400).json({ success: false, message: 'Cannot delete confirmed or completed bookings' });
    }

    if (booking.bookingStatus === 'pending') {
      // Release seats
      await Seat.updateMany(
        { _id: { $in: booking.seats } },
        { $set: { status: 'available', bookedBy: null, bookedAt: null } }
      );
      // Update showtime bookedSeats count
      await Showtime.findByIdAndUpdate(booking.showtime, {
        $inc: { bookedSeats: -booking.numberOfSeats },
      });
    }

    await Booking.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Booking deleted successfully',
    });
  } catch (error) {
    console.error('Booking Controller Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
