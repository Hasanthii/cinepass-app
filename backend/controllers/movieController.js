const Movie = require('../models/Movie');

// CREATE - Add a new movie
exports.createMovie = async (req, res) => {
  try {
    const movie = new Movie(req.body);
    await movie.save();

    res.status(201).json({
      success: true,
      message: 'Movie created successfully',
      data: movie
    });

  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};