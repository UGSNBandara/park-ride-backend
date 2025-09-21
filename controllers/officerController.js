const bcrypt = require('bcrypt');
const Officer = require('../models/Officer');
const Vehicle = require('../models/Vehicle');
const Ticket = require('../models/Ticket');
const VehicleType = require('../models/VehicleType');

// Officer login
const login = async (req, res) => {
  try {
    const { officer_id, password } = req.body;
    const officer = await Officer.findOne({ officer_id });
    if (!officer) return res.status(404).json({ message: 'Officer not found' });

    const isMatch = await bcrypt.compare(password, officer.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

    res.json({ message: 'Login successful', officer });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Officer register (set password for pre-registered officer)
const register = async (req, res) => {
  try {
    const { officer_id, password } = req.body;
    const officer = await Officer.findOne({ officer_id });
    if (!officer) return res.status(404).json({ message: 'Officer not pre-registered' });
    if (officer.password) return res.status(400).json({ message: 'Password already set' });

    const hashedPassword = await bcrypt.hash(password, 10);
    officer.password = hashedPassword;
    await officer.save();

    res.json({ message: 'Password set successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Vehicle entry
const vehicleEntry = async (req, res) => {
  try {
    const { vehicle_id, vehicle_type, officer_id } = req.body;

    // Find vehicle type
    const type = await VehicleType.findOne({ type: vehicle_type });
    if (!type) return res.status(404).json({ message: 'Vehicle type not found' });

    // Find existing vehicle or create
    let vehicle = await Vehicle.findOne({ vehicle_id });
    if (vehicle) {
      if (!vehicle.vehicle_type || vehicle.vehicle_type.toString() !== type._id.toString()) {
        vehicle.vehicle_type = type._id;
        await vehicle.save();
      }
    } else {
      vehicle = new Vehicle({ vehicle_id, vehicle_type: type._id });
      await vehicle.save();
    }

    // Resolve slot code using aliases + regex fallbacks
    const normalize = s => (s || '').toString().trim().toLowerCase();
    const aliases = new Map([
      // A: heavy
      ['heavy vehicle', 'A'],
      // B: cars/vans/3-wheel
      ['motor car', 'B'],
      ['dual purpose', 'B'],
      ['three wheel', 'B'],
      // C: bikes/bicycles
      ['motor bike', 'C'],
      ['foot bike', 'C']
    ]);

    function resolveSlotCode(name) {
      const s = normalize(name);
      if (!s) return null;
      if (aliases.has(s)) return aliases.get(s);
      if (/(heavy|lorry|truck|bus)/.test(s)) return 'A';
      if (/(three\s*-?\s*wheel|3\s*-?\s*wheel|three\s*-?\s*wheeler)/.test(s)) return 'B';
      if (/(car|van|dual\s*purpose)/.test(s)) return 'B';
      if (/(motor\s*bike|motorbike|bike|bicycle|bicycles|foot\s*bike)/.test(s)) return 'C';
      return null;
    }

    const slotCode = resolveSlotCode(type.type);

    // Create ticket (store vehicle_type ref and resolved slot_type code)
    const ticket = new Ticket({
      ticket_id: `TICKET_${Date.now()}`,
      vehicle_id,
      officer_id,
      vehicle_type: type._id,
      slot_type: slotCode,
      entry_time: new Date()
    });
    await ticket.save();

    res.status(201).json({ message: 'Vehicle entered', ticket });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Vehicle exit
const vehicleExit = async (req, res) => {
  try {
    const { ticket_id, officer_id } = req.body;

    const ticket = await Ticket.findOne({ ticket_id });
    if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
    if (ticket.exit_time) return res.status(400).json({ message: 'Vehicle already exited' });

    // Update ticket
    ticket.exit_time = new Date();
    const hours = (ticket.exit_time - ticket.entry_time) / (1000 * 60 * 60);
    const vehicle = await Vehicle.findOne({ vehicle_id: ticket.vehicle_id }).populate('vehicle_type');
    ticket.amount = hours * vehicle.vehicle_type.charge_per_hour;
    await ticket.save();

    res.json({ message: 'Vehicle exited', ticket });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Change password for officer: requires current password
// Body: { officer_id, current_password, new_password }
const changePassword = async (req, res) => {
  try {
    const { officer_id, current_password, new_password } = req.body;
    if (!officer_id || !current_password || !new_password) {
      return res.status(400).json({ message: 'officer_id, current_password and new_password are required' });
    }

    const officer = await Officer.findOne({ officer_id });
    if (!officer) return res.status(404).json({ message: 'Officer not found' });
    if (!officer.password) return res.status(400).json({ message: 'Officer has no password set' });

    const isMatch = await bcrypt.compare(current_password, officer.password);
    if (!isMatch) return res.status(400).json({ message: 'Current password is incorrect' });

    const hashed = await bcrypt.hash(new_password, 10);
    officer.password = hashed;
    await officer.save();

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { login, register, vehicleEntry, vehicleExit, changePassword };