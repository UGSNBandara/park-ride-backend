const bcrypt = require('bcrypt');
const Admin = require('../models/Admin');
const Officer = require('../models/Officer');
const VehicleType = require('../models/VehicleType');

// Admin login
const login = async (req, res) => {
  try {
    const { admin_id, password } = req.body;
    const admin = await Admin.findOne({ admin_id });
    if (!admin) return res.status(404).json({ message: 'Admin not found' });

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

    res.json({ message: 'Login successful', admin });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Add officer (pre-register without password)
const addOfficer = async (req, res) => {
  try {
    const { officer_id, name, phone, email, password } = req.body;

    let hashedPassword;
    if (password) {
      hashedPassword = await bcrypt.hash(password, 10);
    }

    const officer = new Officer({ officer_id, name, phone, email, password: hashedPassword });
    await officer.save();
    res.json({ message: 'Officer added successfully', officer });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get all registered officers (id, name, email)
const getOfficers = async (req, res) => {
  try {
    const officers = await Officer.find({}, 'officer_id name email phone');
    res.json(officers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update vehicle charges
const updateVehicleCharge = async (req, res) => {
  try {
    const { type, charge_per_hour } = req.body;
    const vehicleType = await VehicleType.findOneAndUpdate(
      { type },
      { charge_per_hour },
      { new: true, upsert: true }
    );
    res.json({ message: 'Vehicle charge updated', vehicleType });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get all vehicle types with charges
const getVehicleTypes = async (req, res) => {
  try {
    const vehicleTypes = await VehicleType.find();
    res.json(vehicleTypes);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { login, addOfficer, updateVehicleCharge, getVehicleTypes, getOfficers };