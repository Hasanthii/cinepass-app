const Showtime = require('../models/Showtime');
const Hall = require('../models/Hall');

const populateShowtime = (query) => (
  query.populate('movie').populate('hall')
);

// CREATE - POST /api/showtimes
exports.createShowtime = async (req, res) => {
  try {
    const { hall: hallId } = req.body;

    let availableSeats = req.body.availableSeats;
    if (availableSeats === undefined || availableSeats === null) {
      const hall = await Hall.findById(hallId);
      if (!hall) {
        return res.status(404).json({
          success: false,
          message: 'Hall not found',
        });
      }
      availableSeats = hall.capacity;
    }

    const showtime = new Showtime({
      ...req.body,
      availableSeats,
    });
    await showtime.save();

    const created = await populateShowtime(Showtime.findById(showtime._id));
    return res.status(201).json({
      success: true,
      message: 'Showtime created successfully',
      data: created,
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
};

// READ ALL - GET /api/showtimes
exports.getAllShowtimes = async (req, res) => {
  try {
    const showtimes = await populateShowtime(
      Showtime.find({ isActive: true }).sort({ date: 1, startTime: 1 })
    );
    return res.status(200).json({
      success: true,
      message: 'Showtimes fetched successfully',
      data: showtimes,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// READ ONE - GET /api/showtimes/:id
exports.getShowtimeById = async (req, res) => {
  try {
    const showtime = await populateShowtime(Showtime.findById(req.params.id));
    if (!showtime) {
      return res.status(404).json({
        success: false,
        message: 'Showtime not found',
      });
    }
    return res.status(200).json({
      success: true,
      message: 'Showtime fetched successfully',
      data: showtime,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// READ BY HALL - GET /api/showtimes/hall/:hallId
exports.getShowtimesByHall = async (req, res) => {
  try {
    const showtimes = await populateShowtime(
      Showtime.find({ hall: req.params.hallId, isActive: true }).sort({ date: 1, startTime: 1 })
    );
    return res.status(200).json({
      success: true,
      message: 'Showtimes fetched successfully',
      data: showtimes,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// READ BY MOVIE - GET /api/showtimes/movie/:movieId
exports.getShowtimesByMovie = async (req, res) => {
  try {
    const showtimes = await populateShowtime(
      Showtime.find({ movie: req.params.movieId, isActive: true }).sort({ date: 1, startTime: 1 })
    );
    return res.status(200).json({
      success: true,
      message: 'Showtimes fetched successfully',
      data: showtimes,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// UPDATE - PUT /api/showtimes/:id
exports.updateShowtime = async (req, res) => {
  try {
    const showtime = await populateShowtime(
      Showtime.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
    );
    if (!showtime) {
      return res.status(404).json({
        success: false,
        message: 'Showtime not found',
      });
    }
    return res.status(200).json({
      success: true,
      message: 'Showtime updated successfully',
      data: showtime,
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
};

// DELETE - DELETE /api/showtimes/:id
exports.deleteShowtime = async (req, res) => {
  try {
    const showtime = await Showtime.findByIdAndDelete(req.params.id);
    if (!showtime) {
      return res.status(404).json({
        success: false,
        message: 'Showtime not found',
      });
    }
    return res.status(200).json({
      success: true,
      message: 'Showtime deleted successfully',
      data: showtime,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};
