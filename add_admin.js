const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
require('dotenv').config();

const Admin = require('./models/Admin');

const addAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const hashed = await bcrypt.hash('iamsachini', 10);
    const admin = new Admin({ admin_id: 'ADMIN_SACHINI', name: 'sachini', email: 'sachinisilva@gmail.com', password: hashed });
    await admin.save();
    console.log('Admin added');
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

addAdmin();
