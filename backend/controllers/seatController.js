const mongoose = require('mongoose');
const Seat = require('../models/Seat');
const Hall = require('../models/Hall');
const Showtime = require('../models/Showtime');

const alphabetRow = (i) => {
  // Excel-style: 0->A, 25->Z, 26->AA, ...
  let n = i;
  let s = '';
  do {
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return s;
};

const groupSeatsByRow = (seats) => {
  const map = new Map();
  for (const seat of seats) {
    const row = seat.row;
    if (!map.has(row)) map.set(row, []);
    map.get(row).push({
      _id: seat._id,
      status: seat.status,
      row: seat.row,
      seatNumber: seat.seatNumber,
      seatCode: seat.seatCode,
      price: seat.price,
      bookedBy: seat.bookedBy,
    });
  }
  const rows = Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
    .map(([row, rowSeats]) => ({
      row,
      seats: rowSeats.sort((x, y) => x.seatNumber - y.seatNumber),
    }));
  return rows;
};

// POST /api/seats/generate
exports.generateSeats = async (req, res) => {
  try {
    const { showtimeId, hallId } = req.body;

    if (!showtimeId || !hallId) {
      return res.status(400).json({
        success: false,
        message: 'showtimeId and hallId are required',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(showtimeId) || !mongoose.Types.ObjectId.isValid(hallId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid showtimeId or hallId',
      });
    }

    const [showtime, hall] = await Promise.all([
      Showtime.findById(showtimeId),
      Hall.findById(hallId),
    ]);

    if (!showtime) {
      return res.status(404).json({ success: false, message: 'Showtime not found' });
    }
    if (!hall) {
      return res.status(404).json({ success: false, message: 'Hall not found' });
    }

    // If seats already exist, just return them.
    const existing = await Seat.find({ showtime: showtimeId }).sort({ row: 1, seatNumber: 1 });
    if (existing.length > 0) {
      return res.status(200).json({
        success: true,
        message: 'Seats already generated for this showtime',
        data: existing,
      });
    }

    const capacity = hall.capacity || 0;
    const seatsPerRow = 8;
    const rowsNeeded = Math.max(1, Math.ceil(capacity / seatsPerRow));
    const price = typeof showtime.price === 'number' ? showtime.price : hall.pricePerSeat;

    const docs = [];
    for (let r = 0; r < rowsNeeded; r += 1) {
      const rowLabel = alphabetRow(r);
      for (let c = 1; c <= seatsPerRow; c += 1) {
        const index = r * seatsPerRow + c;
        if (index > capacity) break;
        docs.push({
          showtime: showtimeId,
          hall: hallId,
          row: rowLabel,
          seatNumber: c,
          seatCode: `${rowLabel}${c}`,
          status: 'available',
          price,
        });
      }
    }

    const created = await Seat.insertMany(docs, { ordered: true });
    return res.status(201).json({
      success: true,
      message: 'Seats generated successfully',
      data: created,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// POST /api/seats/custom
exports.createCustomSeat = async (req, res) => {
  try {
    const { showtimeId, hallId, row, seatNumber, price, status = 'available' } = req.body;

    if (!showtimeId || !hallId || !row || !seatNumber) {
      return res.status(400).json({ success: false, message: 'Missing required fields' });
    }

    // Check if it already exists
    const existing = await Seat.findOne({ showtime: showtimeId, row, seatNumber });
    if (existing) {
      return res.status(400).json({ success: false, message: `Seat ${row}${seatNumber} already exists for this showtime` });
    }

    const seatPrice = price !== undefined ? price : 0;
    
    const seat = new Seat({
      showtime: showtimeId,
      hall: hallId,
      row,
      seatNumber,
      price: seatPrice,
      status,
    });
    
    await seat.save();

    return res.status(201).json({
      success: true,
      message: `Custom seat ${row}${seatNumber} created`,
      data: seat,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/seats/showtime/:showtimeId
exports.getSeatsByShowtime = async (req, res) => {
  try {
    const { showtimeId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(showtimeId)) {
      return res.status(400).json({ success: false, message: 'Invalid showtimeId' });
    }

    const seats = await Seat.find({ showtime: showtimeId })
      .select('status row seatNumber seatCode price bookedBy')
      .populate('bookedBy', 'name email')
      .sort({ row: 1, seatNumber: 1 });

    if (seats.length === 0) {
      return res.status(200).json({
        success: true,
        message: 'No seats generated for this showtime yet',
        data: [],
      });
    }

    const grouped = groupSeatsByRow(seats);
    return res.status(200).json({
      success: true,
      message: 'Seats fetched successfully',
      data: grouped,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/seats/:id
exports.getSeatById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid seat id' });
    }
    const seat = await Seat.findById(id);
    if (!seat) {
      return res.status(404).json({ success: false, message: 'Seat not found' });
    }
    return res.status(200).json({
      success: true,
      message: 'Seat fetched successfully',
      data: seat,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/seats/:id
exports.updateSeat = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, price, userId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid seat id' });
    }

    const update = {};
    if (status) {
      if (!['available', 'selected', 'booked', 'blocked'].includes(status)) {
        return res.status(400).json({ success: false, message: 'Invalid status' });
      }
      update.status = status;
      if (status === 'booked') {
        if (userId && mongoose.Types.ObjectId.isValid(userId)) update.bookedBy = userId;
        update.bookedAt = new Date();
      } else {
        update.bookedBy = null;
        update.bookedAt = null;
      }
    }
    
    if (price !== undefined) {
      if (typeof price !== 'number' || price < 0) {
        return res.status(400).json({ success: false, message: 'Invalid price' });
      }
      update.price = price;
    }

    const seat = await Seat.findByIdAndUpdate(id, update, { new: true, runValidators: true });
    if (!seat) {
      return res.status(404).json({ success: false, message: 'Seat not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Seat status updated successfully',
      data: seat,
    });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
};

// POST /api/seats/book
exports.bookSeats = async (req, res) => {
  try {
    const { seatIds, userId } = req.body;
    if (!Array.isArray(seatIds) || seatIds.length === 0) {
      return res.status(400).json({ success: false, message: 'seatIds array is required' });
    }

    const invalid = seatIds.some((x) => !mongoose.Types.ObjectId.isValid(x));
    if (invalid) {
      return res.status(400).json({ success: false, message: 'One or more seatIds are invalid' });
    }

    const bookingUserId =
      (req.user && req.user.id && mongoose.Types.ObjectId.isValid(req.user.id) && req.user.id) ||
      (userId && mongoose.Types.ObjectId.isValid(userId) && userId) ||
      null;

    if (!bookingUserId) {
      return res.status(400).json({ success: false, message: 'userId is required' });
    }

    const seats = await Seat.find({ _id: { $in: seatIds } });
    if (seats.length !== seatIds.length) {
      return res.status(404).json({ success: false, message: 'One or more seats not found' });
    }

    const alreadyBooked = seats.find((s) => s.status === 'booked');
    if (alreadyBooked) {
      return res.status(400).json({
        success: false,
        message: `Seat ${alreadyBooked.seatCode} is already booked`,
      });
    }

    const now = new Date();
    await Seat.updateMany(
      { _id: { $in: seatIds }, status: { $ne: 'booked' } },
      { $set: { status: 'booked', bookedBy: bookingUserId, bookedAt: now } }
    );

    const booked = await Seat.find({ _id: { $in: seatIds } }).select('seatCode price showtime hall');
    const totalPrice = booked.reduce((sum, s) => sum + (s.price || 0), 0);

    return res.status(200).json({
      success: true,
      message: 'Seats booked successfully',
      data: {
        seatIds,
        seatCodes: booked.map((s) => s.seatCode),
        totalPrice,
        bookedAt: now,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/seats/showtime/:showtimeId/reset
exports.resetSeats = async (req, res) => {
  try {
    const { showtimeId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(showtimeId)) {
      return res.status(400).json({ success: false, message: 'Invalid showtimeId' });
    }

    const result = await Seat.updateMany(
      { showtime: showtimeId },
      { $set: { status: 'available', bookedBy: null, bookedAt: null } }
    );

    return res.status(200).json({
      success: true,
      message: 'Seats reset successfully',
      data: { matched: result.matchedCount ?? result.n, modified: result.modifiedCount ?? result.nModified },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/seats/showtime/:showtimeId/row-price
exports.updateRowPrice = async (req, res) => {
  try {
    const { showtimeId } = req.params;
    const { row, price } = req.body;

    if (!mongoose.Types.ObjectId.isValid(showtimeId)) {
      return res.status(400).json({ success: false, message: 'Invalid showtimeId' });
    }
    if (!row || typeof price !== 'number') {
      return res.status(400).json({ success: false, message: 'Row and valid price are required' });
    }

    const result = await Seat.updateMany(
      { showtime: showtimeId, row: row },
      { $set: { price: price } }
    );

    return res.status(200).json({
      success: true,
      message: `Price for row ${row} updated successfully`,
      data: { matched: result.matchedCount ?? result.n, modified: result.modifiedCount ?? result.nModified },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/seats/showtime/:showtimeId
exports.deleteSeatsByShowtime = async (req, res) => {
  try {
    const { showtimeId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(showtimeId)) {
      return res.status(400).json({ success: false, message: 'Invalid showtimeId' });
    }

    const bookedSeats = await Seat.findOne({ showtime: showtimeId, status: 'booked' });
    if (bookedSeats) {
      return res.status(400).json({ success: false, message: 'Cannot delete seats. Some seats are already booked.' });
    }

    const result = await Seat.deleteMany({ showtime: showtimeId });
    return res.status(200).json({
      success: true,
      message: 'Seats deleted successfully',
      data: { deletedCount: result.deletedCount },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/seats/:id
exports.deleteSeat = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid seat id' });
    }
    const seat = await Seat.findById(id);
    if (!seat) {
      return res.status(404).json({ success: false, message: 'Seat not found' });
    }
    if (seat.status === 'booked') {
      return res.status(400).json({ success: false, message: 'Cannot delete a booked seat. Booking history must be maintained.' });
    }

    await Seat.findByIdAndDelete(id);
    return res.status(200).json({
      success: true,
      message: 'Seat deleted successfully',
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

