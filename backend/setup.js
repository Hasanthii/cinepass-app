require('dotenv').config();
const mongoose = require('mongoose');
const bcryptjs = require('bcryptjs');

// Import User model
const User = require('./models/User');

const setupUsers = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('✅ Connected to MongoDB');

    // Test user 1
    const testUsers = [
      { name: 'Test User', email: 'test@example.com', password: '123456' },
      { name: 'Demo User', email: 'demo@example.com', password: 'demo123' },
      { name: 'Admin User', email: 'admin@example.com', password: 'admin123' },
    ];

    for (const userData of testUsers) {
      const existingUser = await User.findOne({ email: userData.email });

      if (existingUser) {
        console.log(`⏭️  User "${userData.email}" already exists, skipping...`);
        continue;
      }

      // Hash password
      const hashedPassword = await bcryptjs.hash(userData.password, 10);

      // Create user
      const newUser = new User({
        name: userData.name,
        email: userData.email,
        password: hashedPassword,
      });

      await newUser.save();
      console.log(`✅ Created user: ${userData.name} (${userData.email})`);
    }

    console.log('\n📊 Database Setup Complete!\n');
    console.log('📋 Test Credentials:');
    console.log('   Email: test@example.com, Password: 123456');
    console.log('   Email: demo@example.com, Password: demo123');
    console.log('   Email: admin@example.com, Password: admin123\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
};

setupUsers();
