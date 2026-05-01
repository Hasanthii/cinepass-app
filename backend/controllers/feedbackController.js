const Feedback = require('../models/Feedback');
const Movie = require('../models/Movie');
const Booking = require('../models/Booking');

// CREATE
exports.createFeedback = async (req, res) => {
  try {
    const { movie, booking, feedbackType, rating, title, review, isAnonymous } = req.body;
    
    // Validation
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, message: 'Rating is required and must be between 1 and 5.' });
    }
    if (!review || review.length < 10) {
      return res.status(400).json({ success: false, message: 'Review must be at least 10 characters long.' });
    }

    if (movie) {
      const movieExists = await Movie.findById(movie);
      if (!movieExists) {
        return res.status(404).json({ success: false, message: 'Movie not found.' });
      }
    }

    if (booking) {
      const bookingExists = await Booking.findOne({ _id: booking, user: req.user.id });
      if (!bookingExists) {
        return res.status(404).json({ success: false, message: 'Booking not found or does not belong to you.' });
      }
    }

    const feedback = new Feedback({
      user: req.user.id,
      movie: movie || null,
      booking: booking || null,
      feedbackType: feedbackType || 'general',
      rating,
      title: title || '',
      review,
      isAnonymous: isAnonymous || false,
      status: 'pending'
    });

    await feedback.save();

    res.status(201).json({ success: true, message: 'Feedback submitted successfully', data: feedback });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// READ ALL (Admin)
exports.getAllFeedback = async (req, res) => {
  try {
    const { status, feedbackType, rating, movieId } = req.query;
    let query = {};
    
    if (status && status !== 'All') query.status = status.toLowerCase();
    if (feedbackType && feedbackType !== 'All') query.feedbackType = feedbackType.toLowerCase();
    if (rating && rating !== 'All') query.rating = parseInt(rating);
    if (movieId) query.movie = movieId;

    const feedback = await Feedback.find(query)
      .populate('user', 'name email')
      .populate('movie', 'title')
      .populate('booking')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: feedback.length, data: feedback });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// READ MY FEEDBACK (User)
exports.getMyFeedback = async (req, res) => {
  try {
    const feedback = await Feedback.find({ user: req.user.id })
      .populate('movie', 'title posterImage')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: feedback.length, data: feedback });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// READ ONE
exports.getFeedbackById = async (req, res) => {
  try {
    const feedback = await Feedback.findById(req.params.id)
      .populate('user', 'name email')
      .populate('movie', 'title genre posterImage')
      .populate('booking')
      .populate('repliedBy', 'name');

    if (!feedback) {
      return res.status(404).json({ success: false, message: 'Feedback not found' });
    }

    if (feedback.user._id.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to view this feedback' });
    }

    res.status(200).json({ success: true, data: feedback });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// READ BY MOVIE
exports.getFeedbackByMovie = async (req, res) => {
  try {
    const feedback = await Feedback.find({ movie: req.params.movieId, status: 'approved' })
      .populate('user', 'name')
      .sort({ createdAt: -1 });

    // Handle anonymous users
    const processedFeedback = feedback.map(item => {
      const obj = item.toObject();
      if (obj.isAnonymous && obj.user) {
        obj.user.name = 'Anonymous';
      }
      return obj;
    });

    const averageRating = processedFeedback.length > 0 
      ? processedFeedback.reduce((acc, item) => acc + item.rating, 0) / processedFeedback.length 
      : 0;

    res.status(200).json({ 
      success: true, 
      count: processedFeedback.length, 
      averageRating: averageRating.toFixed(1), 
      data: processedFeedback 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// READ STATS (Admin)
exports.getFeedbackStats = async (req, res) => {
  try {
    const total = await Feedback.countDocuments();
    const pending = await Feedback.countDocuments({ status: 'pending' });
    const approved = await Feedback.countDocuments({ status: 'approved' });
    const rejected = await Feedback.countDocuments({ status: 'rejected' });
    
    const feedbackList = await Feedback.find();
    
    let totalRating = 0;
    const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    const byType = { general: 0, movie: 0, hall: 0, booking: 0, app: 0 };

    feedbackList.forEach(item => {
      totalRating += item.rating;
      if (ratingDistribution[item.rating] !== undefined) {
        ratingDistribution[item.rating]++;
      }
      if (byType[item.feedbackType] !== undefined) {
        byType[item.feedbackType]++;
      }
    });

    const averageRating = total > 0 ? (totalRating / total).toFixed(1) : 0;
    
    const recentFeedback = await Feedback.find()
      .populate('user', 'name')
      .sort({ createdAt: -1 })
      .limit(5);

    res.status(200).json({
      success: true,
      data: {
        total,
        pending,
        approved,
        rejected,
        averageRating,
        ratingDistribution,
        byType,
        recentFeedback
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// UPDATE (User edits own)
exports.updateFeedback = async (req, res) => {
  try {
    const { rating, title, review, isAnonymous } = req.body;
    let feedback = await Feedback.findById(req.params.id);

    if (!feedback) {
      return res.status(404).json({ success: false, message: 'Feedback not found' });
    }

    if (feedback.user.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this feedback' });
    }

    if (feedback.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Can only edit pending feedback' });
    }

    if (rating) feedback.rating = rating;
    if (title !== undefined) feedback.title = title;
    if (review) {
       if (review.length < 10) return res.status(400).json({ success: false, message: 'Review must be at least 10 characters long.' });
       feedback.review = review;
    }
    if (isAnonymous !== undefined) feedback.isAnonymous = isAnonymous;

    await feedback.save();

    res.status(200).json({ success: true, message: 'Feedback updated successfully', data: feedback });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// UPDATE STATUS (Admin)
exports.updateFeedbackStatus = async (req, res) => {
  try {
    const { status, rejectionReason } = req.body;
    
    if (!['pending', 'approved', 'rejected'].includes(status)) {
       return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    let feedback = await Feedback.findById(req.params.id);

    if (!feedback) {
      return res.status(404).json({ success: false, message: 'Feedback not found' });
    }

    feedback.status = status;
    if (status === 'rejected' && rejectionReason) {
       // Optional: Could store rejection reason in db if schema is updated, but leaving as is for now or maybe add to adminReply
       // feedback.adminReply = `Rejected Reason: ${rejectionReason}`;
       // feedback.adminReplyAt = Date.now();
       // feedback.repliedBy = req.user.id;
    }

    await feedback.save();

    res.status(200).json({ success: true, message: 'Feedback status updated', data: feedback });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ADMIN REPLY
exports.addAdminReply = async (req, res) => {
  try {
    const { adminReply } = req.body;
    let feedback = await Feedback.findById(req.params.id);

    if (!feedback) {
      return res.status(404).json({ success: false, message: 'Feedback not found' });
    }

    feedback.adminReply = adminReply;
    feedback.adminReplyAt = Date.now();
    feedback.repliedBy = req.user.id;

    await feedback.save();

    res.status(200).json({ success: true, message: 'Admin reply added successfully', data: feedback });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// MARK HELPFUL
exports.markHelpful = async (req, res) => {
  try {
    let feedback = await Feedback.findById(req.params.id);

    if (!feedback) {
      return res.status(404).json({ success: false, message: 'Feedback not found' });
    }

    feedback.helpfulCount += 1;
    await feedback.save();

    res.status(200).json({ success: true, message: 'Marked as helpful', helpfulCount: feedback.helpfulCount });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// REPORT FEEDBACK
exports.reportFeedback = async (req, res) => {
  try {
    let feedback = await Feedback.findById(req.params.id);

    if (!feedback) {
      return res.status(404).json({ success: false, message: 'Feedback not found' });
    }

    if (feedback.reportedBy.includes(req.user.id)) {
      return res.status(400).json({ success: false, message: 'You have already reported this feedback' });
    }

    feedback.reportedBy.push(req.user.id);
    feedback.reportCount += 1;

    if (feedback.reportCount >= 3) {
      feedback.status = 'pending';
    }

    await feedback.save();

    res.status(200).json({ success: true, message: 'Feedback reported successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// DELETE
exports.deleteFeedback = async (req, res) => {
  try {
    let feedback = await Feedback.findById(req.params.id);

    if (!feedback) {
      return res.status(404).json({ success: false, message: 'Feedback not found' });
    }

    if (feedback.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this feedback' });
    }

    await feedback.deleteOne();

    res.status(200).json({ success: true, message: 'Feedback deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
