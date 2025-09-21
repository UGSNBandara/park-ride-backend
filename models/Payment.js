const mongoose = require('mongoose');

const PaymentSchema = new mongoose.Schema({
  payment_id: { type: String, required: true, unique: true },
  ticket_id: { type: String, required: true },
  officer_id: { type: String, required: true },
  payment_status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'pending' }
}, { timestamps: true });

module.exports = mongoose.model('Payment', PaymentSchema);