const mongoose = require('mongoose');

const SlotTypeSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  capacity: { type: Number, required: true },
  occupied: { type: Number, default: 0 },
  updatedAt: { type: Date }
});

module.exports = mongoose.model('SlotType', SlotTypeSchema);
