const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Request Logging Middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected successfully!');
    console.log('📦 Database:', mongoose.connection.name);
    console.log('🌐 Host:', mongoose.connection.host);
  })
  .catch(err => {
    console.log('❌ MongoDB connection failed!');
    console.log('🔴 Error:', err.message);
  });

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/movies', require('./routes/movieRoutes'));
app.use('/api/halls', require('./routes/hallRoutes'));
app.use('/api/showtimes', require('./routes/showtimeRoutes'));
app.use('/api/seats', require('./routes/seatRoutes'));
app.use('/api/promotions', require('./routes/promotionRoutes'));
app.use('/api/feedback', require('./routes/feedbackRoutes'));
app.use('/api/bookings', require('./routes/bookingRoutes'));
app.use('/api/payments', require('./routes/paymentRoutes'));

// Test route
app.get('/', (req, res) => {
  res.json({
    server: '✅ Server is running!',
    database: mongoose.connection.readyState === 1 ? '✅ Connected' : '❌ Not connected',
    databaseName: mongoose.connection.name
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('--- GLOBAL ERROR ---');
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});