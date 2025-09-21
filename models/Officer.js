const mongoose = require('mongoose');

const OfficerSchema = new mongoose.Schema({
  officer_id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  email: { type: String, required: false, unique: false },
  password: { type: String, required: false },
  phone: { type: String }
});

module.exports = mongoose.model('Officer', OfficerSchema);