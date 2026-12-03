require('dotenv').config();
const app = require('./app');
const { connectDB } = require('./config/db');
const { seedDatabase } = require('./seeds/seedData');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();

    // Auto-seed when database is empty in dev/in-memory mode so dashboards work immediately
    if (process.env.USE_IN_MEMORY_DB === 'true' || process.env.AUTO_SEED_IF_EMPTY === 'true') {
      await seedDatabase({ force: false });
    }

    app.listen(PORT, () => {
      console.log(`CivicLens API server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start CivicLens server:', err);
    process.exit(1);
  }
}

startServer();
