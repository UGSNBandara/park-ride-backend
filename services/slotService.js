const SlotType = require('../models/SlotType');
const Ticket = require('../models/Ticket');
const Vehicle = require('../models/Vehicle');

// Map vehicle type name to slot code
const DEFAULT_SLOT_MAP = {
  'Heavy Vehicles': 'A',
  'Cars / Vans / 3-wheel': 'B',
  'Bikes / Bicycles': 'C'
};

// Recalculate occupied counts based on parked tickets
async function updateSlotOccupancy(slotMap = DEFAULT_SLOT_MAP) {
  try {
    // Fast path: count tickets by ticket.slot_type (ticket holds slot code already)
    const ticketsWithSlot = await Ticket.aggregate([
      { $match: { exit_time: null, slot_type: { $ne: null } } },
      { $group: { _id: '$slot_type', count: { $sum: 1 } } }
    ]);

    const slotCounts = {};
    for (const r of ticketsWithSlot) slotCounts[r._id] = r.count;

    // For tickets without slot_type, fallback to mapping via vehicle_type -> slot code
    const ticketsWithoutSlot = await Ticket.find({ exit_time: null, $or: [{ slot_type: null }, { slot_type: { $exists: false } }] });
    for (const t of ticketsWithoutSlot) {
      const v = await Vehicle.findOne({ vehicle_id: t.vehicle_id }).populate('vehicle_type');
      if (!v || !v.vehicle_type) continue;
      const typeName = v.vehicle_type.type;
      const code = slotMap[typeName];
      if (!code) continue;
      slotCounts[code] = (slotCounts[code] || 0) + 1;
    }

    // Update SlotType documents for each code in slotMap
    const codesSeen = new Set(Object.values(slotMap));
    for (const code of codesSeen) {
      const occupied = slotCounts[code] || 0;
      await SlotType.findOneAndUpdate({ code }, { occupied, updatedAt: new Date() });
    }
  } catch (err) {
    console.error('Error updating slot occupancy:', err);
    throw err;
  }
}

// Express handler to return slot status
async function getSlotsStatus(req, res) {
  try {
    const slots = await SlotType.find();
    // also include available count
    const result = slots.map(s => ({
      code: s.code,
      name: s.name,
      capacity: s.capacity,
      occupied: s.occupied || 0,
      available: s.capacity - (s.occupied || 0),
      updatedAt: s.updatedAt
    }));
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

// Start periodic updater (runs immediately and every intervalMs)
function startSlotUpdater(intervalMs = 30 * 1000, slotMap = DEFAULT_SLOT_MAP) {
  // run immediately
  updateSlotOccupancy(slotMap).catch(() => {});
  // schedule
  const id = setInterval(() => updateSlotOccupancy(slotMap).catch(() => {}), intervalMs);
  return id;
}

module.exports = { updateSlotOccupancy, getSlotsStatus, startSlotUpdater };
