const Ticket = require('../models/Ticket');

// Get ticket by ID
const getTicket = async (req, res) => {
  try {
    const { ticket_id } = req.params;
    const ticket = await Ticket.findOne({ ticket_id });
    if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
    res.json(ticket);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get tickets by officer
const getTicketsByOfficer = async (req, res) => {
  try {
    const { officer_id } = req.params;
    const tickets = await Ticket.find({ officer_id });
    res.json(tickets);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get vehicles currently in park (tickets without exit_time)
const getVehiclesInPark = async (req, res) => {
  try {
    // Populate vehicle_type so responses include type details, and include slot_type stored on ticket
    const tickets = await Ticket.find({ exit_time: null }).populate('vehicle_type');

    // Format response to ensure slot_type is present
    const result = tickets.map(t => ({
      _id: t._id,
      ticket_id: t.ticket_id,
      vehicle_id: t.vehicle_id,
      officer_id: t.officer_id,
      entry_time: t.entry_time,
      vehicle_type: t.vehicle_type || null,
      slot_type: t.slot_type || null,
      exit_time: t.exit_time || null,
      amount: t.amount || null
    }));

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getTicket, getTicketsByOfficer, getVehiclesInPark };

// Get vehicles that have exited (tickets with exit_time set)
// Supports optional query param `range` with values: today | week | month | all
// - today: exits from start of today
// - week: exits in the last 7 days
// - month: exits in the last 30 days
// - all (default): no date filtering
const getVehiclesExited = async (req, res) => {
  try {
    const { range } = req.query || {};

    // Build base query for tickets that have an exit_time
    const query = { exit_time: { $ne: null } };

    if (range) {
      const r = String(range).toLowerCase();
      const now = new Date();

      if (r === 'today') {
        // start of today (inclusive)
        const startOfToday = new Date(now);
        startOfToday.setHours(0, 0, 0, 0);
        // start of tomorrow (exclusive end)
        const startOfTomorrow = new Date(startOfToday);
        startOfTomorrow.setDate(startOfTomorrow.getDate() + 1);
        query.exit_time = { $gte: startOfToday, $lt: startOfTomorrow };
      } else if (r === 'week') {
        const start = new Date(now);
        start.setDate(start.getDate() - 7);
        query.exit_time = { $gte: start, $lte: now };
      } else if (r === 'month') {
        const start = new Date(now);
        start.setDate(start.getDate() - 30);
        query.exit_time = { $gte: start, $lte: now };
      } // else if 'all' or unknown, keep default (no extra filter)
    }

    const tickets = await Ticket.find(query).populate('vehicle_type');
    const result = tickets.map(t => ({
      _id: t._id,
      ticket_id: t.ticket_id,
      vehicle_id: t.vehicle_id,
      officer_id: t.officer_id,
      entry_time: t.entry_time,
      exit_time: t.exit_time,
      vehicle_type: t.vehicle_type || null,
      slot_type: t.slot_type || null,
      amount: t.amount || null
    }));
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports.getVehiclesExited = getVehiclesExited;