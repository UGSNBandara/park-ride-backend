const mongoose = require('mongoose');

const VehicleSchema = new mongoose.Schema({
  vehicle_id: { type: String, required: true, unique: true },
  vehicle_type: { type: mongoose.Schema.Types.ObjectId, ref: 'VehicleType', required: true }
});

module.exports = mongoose.model('Vehicle', VehicleSchema);