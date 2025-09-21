require('dotenv').config();
const mongoose = require('mongoose');
const SlotType = require('./models/SlotType');

const slots = [
  { code: 'A', name: 'Heavy Vehicles', capacity: 50 },
  { code: 'B', name: 'Cars / Vans / 3-wheel', capacity: 100 },
  { code: 'C', name: 'Bikes / Bicycles', capacity: 150 }
];

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    for (const s of slots) {
      const res = await SlotType.findOneAndUpdate(
        { code: s.code },
        { name: s.name, capacity: s.capacity, updatedAt: new Date() },
        { upsert: true, new: true }
      );
      console.log('Upserted', res.code, res.name, res.capacity);
    }
    console.log('Seeding slot types complete');
    process.exit(0);
  } catch (err) {
    console.error('Seeding slot types error:', err);
    process.exit(1);
  }
};

seed();
