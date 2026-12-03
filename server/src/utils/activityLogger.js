const ActivityLog = require('../models/ActivityLog');

async function logActivity({
  actor,
  actorName,
  actorRole,
  actionType,
  targetType = 'System',
  targetId = '',
  summary,
  req = null,
}) {
  try {
    if (!actor || !summary) return null;
    const ipAddress =
      req?.headers?.['x-forwarded-for']?.split(',')[0]?.trim() ||
      req?.socket?.remoteAddress ||
      '';
    return await ActivityLog.create({
      actor,
      actorName: actorName || 'User',
      actorRole: actorRole || 'citizen',
      actionType,
      targetType,
      targetId: targetId ? String(targetId) : '',
      summary,
      ipAddress,
    });
  } catch (err) {
    console.error('Activity log error:', err.message);
    return null;
  }
}

module.exports = { logActivity };
