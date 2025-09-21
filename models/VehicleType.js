const mongoose = require('mongoose');

const VehicleTypeSchema = new mongoose.Schema({
  type: { type: String, required: true, unique: true },
  charge_per_hour: { type: Number, required: true }
});

module.exports = mongoose.model('VehicleType', VehicleTypeSchema);