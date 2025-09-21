# Backend

Simple Node.js + Express backend for the parking/ticketing system.

## Quick start (for someone who just unzips the project)

1. Install dependencies

```bash
npm install
```

2. Add a `.env` file at the project root and set your MongoDB connection string:

```
MONGO_URI=mongodb+srv://<user>:<pass>@cluster0.mongodb.net/parking?retryWrites=true&w=majority
# (replace with your Atlas or local MongoDB URL)
```

3. Populate initial data (run these scripts once after the DB is reachable):

```bash
node scripts/add_admin.js
node scripts/seed_slot.js
node scripts/seedv echi.js
# adjust script names if they differ in this repo (e.g. seed_vehicle.js)
```

4. Start the server

```bash
npm start
```

Server will run at http://localhost:3000

Notes
- Ensure your MongoDB Atlas cluster allows connections from your IP (or use 0.0.0.0/0 for testing).
- If any seed script name is incorrect, list the `scripts/` folder and run the appropriate file.