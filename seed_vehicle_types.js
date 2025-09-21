require('dotenv').config();
const mongoose = require('mongoose');
const VehicleType = require('./models/VehicleType');

const types = [
  { type: 'Motor Car', charge_per_hour: 50.00 },
  { type: 'Three Wheel', charge_per_hour: 30.00 },
  { type: 'Dual Purpose', charge_per_hour: 70.00 },
  { type: 'Heavy Vehicle', charge_per_hour: 100.00 },
  { type: 'Motor Bike', charge_per_hour: 30.00 },
  { type: 'Foot Bikes', charge_per_hour: 20.00 }
];

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    for (const t of types) {
      const res = await VehicleType.findOneAndUpdate(
        { type: t.type },
        { charge_per_hour: t.charge_per_hour },
        { upsert: true, new: true }
      );
      console.log('Upserted', res.type, res.charge_per_hour);
    }
    console.log('Seeding complete');
    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  }
};

seed();
