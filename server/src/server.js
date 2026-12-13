require('dotenv').config();
const app = require('./app');
const { connectDB } = require('./config/db');
const { seedDatabase } = require('./seeds/seedData');
const {
  checkAndEscalateComplaints,
} = require('./services/escalationService');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();

    // Auto-seed when database is empty in dev/in-memory mode
    if (
      process.env.USE_IN_MEMORY_DB === 'true' ||
      process.env.AUTO_SEED_IF_EMPTY === 'true'
    ) {
      await seedDatabase({ force: false });
    }

    app.listen(PORT, () => {
      console.log(`CivicLens API server running on http://localhost:${PORT}`);
    });

    // Run escalation check immediately after startup
    checkAndEscalateComplaints().catch((err) => {
      console.error('Initial escalation check failed:', err);
    });

    // Automatically check complaints every 5 minutes
    setInterval(() => {
      checkAndEscalateComplaints().catch((err) => {
        console.error('Automatic escalation check failed:', err);
      });
    }, 5 * 60 * 1000);

    console.log('Automatic complaint escalation scheduler started.');
  } catch (err) {
    console.error('Failed to start CivicLens server:', err);
    process.exit(1);
  }
}

startServer();