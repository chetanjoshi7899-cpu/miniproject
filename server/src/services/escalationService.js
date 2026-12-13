const Complaint = require('../models/Complaint');
const Notification = require('../models/Notification');
const User = require('../models/User');

// Resolution deadlines based on complaint priority
const SLA_HOURS = {
  Critical: 24,
  High: 72,
  Medium: 168,
  Low: 336,
};

// Calculate escalation level based on how long a complaint is overdue
function calculateEscalationLevel(complaint, now = new Date()) {
  const createdAt = new Date(complaint.createdAt);

  const allowedHours =
    SLA_HOURS[complaint.priority] || SLA_HOURS.Medium;

  const deadline = new Date(
    createdAt.getTime() + allowedHours * 60 * 60 * 1000
  );

  const overdueHours =
    (now.getTime() - deadline.getTime()) / (60 * 60 * 1000);

  if (overdueHours < 0) return 0;
  if (overdueHours >= 72) return 3;
  if (overdueHours >= 24) return 2;

  return 1;
}

// Check and escalate overdue complaints
async function checkAndEscalateComplaints() {
  const now = new Date();

  const complaints = await Complaint.find({
    status: { $nin: ['Resolved', 'Closed'] },
    isRemoved: { $ne: true },
  });

  const admins = await User.find({
    role: 'admin',
    isActive: true,
  }).select('_id');

  let escalatedCount = 0;

  for (const complaint of complaints) {
    const newLevel = calculateEscalationLevel(complaint, now);
    const currentLevel = complaint.escalation?.level || 0;

    // Skip complaints that do not need a higher escalation level
    if (newLevel <= currentLevel) continue;

    complaint.escalation = {
      level: newLevel,
      isEscalated: true,
      lastEscalatedAt: now,
      reason: `Complaint overdue. Escalation level ${newLevel}.`,
    };

    await complaint.save();

    for (const admin of admins) {
      await Notification.create({
        recipient: admin._id,
        complaint: complaint._id,
        complaintCode: complaint.complaintId,
        title: `Complaint Escalated - Level ${newLevel}`,
        message: `Complaint ${complaint.complaintId} is overdue and has reached escalation level ${newLevel}.`,
        type: 'escalation',
      });
    }

    escalatedCount++;
  }

  console.log(
    `Complaint escalation check completed. Newly escalated: ${escalatedCount}`
  );

  return escalatedCount;
}

module.exports = {
  checkAndEscalateComplaints,
  calculateEscalationLevel,
};