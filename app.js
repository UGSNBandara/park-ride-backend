const express = require('express');
const connectDB = require('./db');
const officerController = require('./controllers/officerController');
const adminController = require('./controllers/adminController');
const ticketController = require('./controllers/ticketController');
const paymentController = require('./controllers/paymentController');
const slotService = require('./services/slotService');
const cors = require('cors');
const app = express();
const port = 3000;

// Connect to database
connectDB();

// Middleware
app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Parking Ticketing System API');
});

// Officer routes
app.post('/officer/login', officerController.login);
app.post('/officer/register', officerController.register);
app.post('/officer/vehicle-entry', officerController.vehicleEntry);
app.post('/officer/vehicle-exit', officerController.vehicleExit);
app.post('/officer/change-password', officerController.changePassword);

// Admin routes
app.post('/admin/login', adminController.login);
app.post('/admin/add-officer', adminController.addOfficer);
app.post('/admin/update-charge', adminController.updateVehicleCharge);
app.get('/admin/vehicle-types', adminController.getVehicleTypes);
app.get('/admin/officers', adminController.getOfficers);

// Ticket routes
app.get('/ticket/:ticket_id', ticketController.getTicket);
app.get('/tickets/vehicles-in-park', ticketController.getVehiclesInPark);
app.get('/tickets/vehicles-exited', ticketController.getVehiclesExited);

// Slot status endpoint
app.get('/slots/status', slotService.getSlotsStatus);

// Start slot occupancy updater (runs immediately and every 30s)
slotService.startSlotUpdater(30 * 1000);

app.post('/payment/generate-slip', paymentController.generateSlip);
app.get('/payments', paymentController.getPayments);
app.get('/payments/last-7-days', paymentController.getPaymentsLast7Days);

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});