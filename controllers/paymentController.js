const Payment = require('../models/Payment');
const Ticket = require('../models/Ticket');
const Vehicle = require('../models/Vehicle');
const VehicleType = require('../models/VehicleType');

// Process payment
// Helper to create a payment record
const createPayment = async (ticket_id, officer_id, payment_status = 'pending') => {
  const payment = new Payment({
    payment_id: `PAY_${Date.now()}`,
    ticket_id,
    officer_id,
    payment_status
  });
  await payment.save();
  return payment;
};

// Process payment (API)
const processPayment = async (req, res) => {
  try {
    const { ticket_id, officer_id, payment_status } = req.body;

    // Find ticket
    const ticket = await Ticket.findOne({ ticket_id });
    if (!ticket) return res.status(404).json({ message: 'Ticket not found' });

    const payment = await createPayment(ticket_id, officer_id, payment_status);
    res.json({ message: 'Payment processed', payment });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get payment by ID
const getPayment = async (req, res) => {
  try {
    const { payment_id } = req.params;
    const payment = await Payment.findOne({ payment_id });
    if (!payment) return res.status(404).json({ message: 'Payment not found' });
    res.json(payment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { processPayment, getPayment };

// Generate payment slip (sets exit_time if missing, computes amount)
const generateSlip = async (req, res) => {
  try {
    const { ticket_id, officer_id } = req.body;
    if (!ticket_id) return res.status(400).json({ message: 'ticket_id is required' });

    const ticket = await Ticket.findOne({ ticket_id });
    if (!ticket) return res.status(404).json({ message: 'Ticket not found' });

    // If no exit_time yet, set to now (vehicle is exiting)
    if (!ticket.exit_time) {
      ticket.exit_time = new Date();
    }

    // Determine rate and type name from ticket.vehicle_type first
    let ratePerHour = 0;
    let typeName = null;
    if (ticket.vehicle_type) {
      const vt = await VehicleType.findById(ticket.vehicle_type);
      if (vt) {
        ratePerHour = vt.charge_per_hour || 0;
        typeName = vt.type || null;
      }
    }

    // Fallback: derive from Vehicle if needed
    if (!ratePerHour) {
      const v = await Vehicle.findOne({ vehicle_id: ticket.vehicle_id }).populate('vehicle_type');
      if (v && v.vehicle_type) {
        ratePerHour = v.vehicle_type.charge_per_hour || 0;
        typeName = v.vehicle_type.type || null;
        // backfill ticket.vehicle_type for future queries
        ticket.vehicle_type = v.vehicle_type._id;
      }
    }

    // Calculate amount
    const hours = (ticket.exit_time - ticket.entry_time) / (1000 * 60 * 60);
    const roundedHours = Math.max(0, Number(hours.toFixed(2)));
    const amount = Number((roundedHours * ratePerHour).toFixed(2));
    ticket.amount = amount;
    await ticket.save();

    const slip = {
      ticket_id: ticket.ticket_id,
      vehicle_id: ticket.vehicle_id,
      officer_id: ticket.officer_id,
      entry_time: ticket.entry_time,
      exit_time: ticket.exit_time,
      vehicle_type: {
        name: typeName,
        rate_per_hour: ratePerHour
      },
      slot_type: ticket.slot_type || null,
      hours: roundedHours,
      amount: ticket.amount
    };

    // Create payment record (pending)
    const payment = await createPayment(ticket.ticket_id, officer_id || ticket.officer_id, 'pending');
    return res.status(200).json({ message: 'Payment slip generated', slip, payment });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get payment summaries for several ranges at once:
// Returns sums and counts for: all, today (calendar day), week (last 7 days), month (last 30 days)
// Does not require query params; calling GET /payments will return a JSON with all four summaries.
const getPayments = async (req, res) => {
  try {
    const now = new Date();

    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfTomorrow = new Date(startOfToday);
    startOfTomorrow.setDate(startOfTomorrow.getDate() + 1);

    const startOfWeek = new Date();
    startOfWeek.setHours(0, 0, 0, 0);
    startOfWeek.setDate(startOfWeek.getDate() - 7);

    const startOfMonth = new Date();
    startOfMonth.setHours(0, 0, 0, 0);
    startOfMonth.setDate(startOfMonth.getDate() - 30);

    // Helper: given a filter on Payment.createdAt, compute count and total (from ticket.amount)
    const computeSummary = async (filter) => {
      const payments = await Payment.find(filter || {});
      const count = payments.length;
      if (count === 0) return { total: 0, count: 0 };

      const ticketIds = payments.map(p => p.ticket_id).filter(Boolean);
      const tickets = await Ticket.find({ ticket_id: { $in: ticketIds } });
      const ticketMap = tickets.reduce((m, t) => {
        m[t.ticket_id] = Number(t.amount || 0);
        return m;
      }, {});

      const total = payments.reduce((sum, p) => sum + (ticketMap[p.ticket_id] || 0), 0);
      return { total: Number(total.toFixed(2)), count };
    };

    const [allSummary, todaySummary, weekSummary, monthSummary] = await Promise.all([
      computeSummary(null),
      computeSummary({ createdAt: { $gte: startOfToday, $lt: startOfTomorrow } }),
      computeSummary({ createdAt: { $gte: startOfWeek, $lte: now } }),
      computeSummary({ createdAt: { $gte: startOfMonth, $lte: now } })
    ]);

    res.json({ all: allSummary, today: todaySummary, week: weekSummary, month: monthSummary });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { processPayment, getPayment, generateSlip, getPayments };

// Get last 7 days payments summary for plotting
const getPaymentsLast7Days = async (req, res) => {
  try {
    const results = [];
    const today = new Date();
    // normalize to start of today
    today.setHours(0, 0, 0, 0);

    for (let i = 6; i >= 0; i--) {
      const dayStart = new Date(today);
      dayStart.setDate(today.getDate() - i);
      const dayEnd = new Date(dayStart);
      dayEnd.setDate(dayStart.getDate() + 1);

      const payments = await Payment.find({ createdAt: { $gte: dayStart, $lt: dayEnd } });
      const ticketIds = payments.map(p => p.ticket_id).filter(Boolean);
      const tickets = await Ticket.find({ ticket_id: { $in: ticketIds } });
      const ticketMap = tickets.reduce((m, t) => { m[t.ticket_id] = Number(t.amount || 0); return m; }, {});
      const total = payments.reduce((s, p) => s + (ticketMap[p.ticket_id] || 0), 0);

      results.push({ date: dayStart.toISOString().slice(0, 10), total: Number(total.toFixed(2)), count: payments.length });
    }

    res.json({ days: results });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Export the last-7-days handler
module.exports.getPaymentsLast7Days = getPaymentsLast7Days;