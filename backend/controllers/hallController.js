const Hall = require('../models/Hall');
const Showtime = require('../models/Showtime');
const Seat = require('../models/Seat');

// CREATE - POST /api/halls
exports.createHall = async (req, res) => {
  try {
    const hall = new Hall(req.body);
    await hall.save();
    return res.status(201).json({
      success: true,
      message: 'Hall created successfully',
      data: hall,
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
};

// READ ALL (only active) - GET /api/halls
exports.getAllHalls = async (req, res) => {
  try {
    const halls = await Hall.find({ isActive: true }).sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      message: 'Halls fetched successfully',
      data: halls,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// READ ONE - GET /api/halls/:id
exports.getHallById = async (req, res) => {
  try {
    const hall = await Hall.findById(req.params.id);
    if (!hall) {
      return res.status(404).json({
        success: false,
        message: 'Hall not found',
      });
    }
    return res.status(200).json({
      success: true,
      message: 'Hall fetched successfully',
      data: hall,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// UPDATE - PUT /api/halls/:id
exports.updateHall = async (req, res) => {
  try {
    const previousHall = await Hall.findById(req.params.id);
    if (!previousHall) {
      return res.status(404).json({
        success: false,
        message: 'Hall not found',
      });
    }

    const hall = await Hall.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (typeof req.body.capacity === 'number' && req.body.capacity !== previousHall.capacity) {
      const showtimes = await Showtime.find({ hall: hall._id, isActive: true });
      if (showtimes.length > 0) {
        const bulkOps = showtimes.map((st) => ({
          updateOne: {
            filter: { _id: st._id },
            update: {
              $set: {
                availableSeats: Math.max(0, hall.capacity - (Number(st.bookedSeats) || 0)),
              },
            },
          },
        }));
        await Showtime.bulkWrite(bulkOps);
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Hall updated successfully',
      data: hall,
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
};

// DELETE - DELETE /api/halls/:id
exports.deleteHall = async (req, res) => {
  try {
    const hall = await Hall.findById(req.params.id);
    if (!hall) {
      return res.status(404).json({
        success: false,
        message: 'Hall not found',
      });
    }

    const showtimes = await Showtime.find({ hall: hall._id });
    const showtimeIds = showtimes.map((st) => st._id);
    if (showtimeIds.length > 0) {
      await Seat.deleteMany({ showtime: { $in: showtimeIds } });
      await Showtime.deleteMany({ hall: hall._id });
    }
    await Hall.findByIdAndDelete(req.params.id);

    return res.status(200).json({
      success: true,
      message: 'Hall and related showtimes deleted successfully',
      data: hall,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// READ BY TYPE - GET /api/halls/type/:type
exports.getHallsByType = async (req, res) => {
  try {
    const type = req.params.type;
    const halls = await Hall.find({ type, isActive: true }).sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      message: 'Halls fetched successfully',
      data: halls,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};
