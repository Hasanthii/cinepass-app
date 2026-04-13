const admin = new User({
  name: process.env.ADMIN_NAME,
  email: process.env.ADMIN_EMAIL,
  password: hashedPassword,
  role: 'admin'
});