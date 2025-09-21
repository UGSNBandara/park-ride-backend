const mongoose = require('mongoose');

const TicketSchema = new mongoose.Schema({
  ticket_id: { type: String, required: true, unique: true },
  vehicle_id: { type: String, required: true },
  officer_id: { type: String, required: true },
  vehicle_type: { type: mongoose.Schema.Types.ObjectId, ref: 'VehicleType' },
  entry_time: { type: Date, required: true },
  exit_time: { type: Date },
  amount: { type: Number },
  // slot_type stores the SlotType.code (e.g. 'A', 'B', 'C') assigned to this ticket
  slot_type: { type: String }
});

module.exports = mongoose.model('Ticket', TicketSchema);