const {
  CATEGORY_DEPARTMENT_MAP,
  CRITICAL_KEYWORDS,
  HIGH_KEYWORDS,
  PRIORITIES,
} = require('../config/constants');

/**
 * Computes the great-circle distance (in km) between two lat/lng points
 * using the Haversine formula.
 */
function calculateHaversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(3));
}

/**
 * Deterministic category-to-department mapping (no AI).
 */
function suggestDepartmentCode(category) {
  const entry = CATEGORY_DEPARTMENT_MAP[category];
  return entry ? entry.departmentCode : 'GEN-GRIEVANCE';
}

/**
 * Deterministic priority scoring rule engine based on:
 * 1. Category base priority
 * 2. Exact keyword matches in title/description
 * 3. Citizen upvote thresholds
 */
function evaluateAutoPriority({ category, title = '', description = '', upvoteCount = 0 }) {
  const rank = { Low: 1, Medium: 2, High: 3, Critical: 4 };
  const entry = CATEGORY_DEPARTMENT_MAP[category];
  let priority = entry ? entry.basePriority : 'Low';
  const reasons = [`Category baseline (${priority})`];

  const text = `${title} ${description}`.toLowerCase();

  const matchedCritical = CRITICAL_KEYWORDS.filter((kw) => text.includes(kw));
  if (matchedCritical.length > 0) {
    priority = 'Critical';
    reasons.push(`Critical hazard keyword: "${matchedCritical[0]}"`);
  } else {
    const matchedHigh = HIGH_KEYWORDS.filter((kw) => text.includes(kw));
    if (matchedHigh.length > 0 && rank[priority] < rank.High) {
      priority = 'High';
      reasons.push(`High urgency keyword: "${matchedHigh[0]}"`);
    }
  }

  if (upvoteCount >= 25 && rank[priority] < rank.Critical) {
    priority = 'Critical';
    reasons.push('25+ citizen upvotes');
  } else if (upvoteCount >= 10 && rank[priority] < rank.High) {
    priority = 'High';
    reasons.push('10+ citizen upvotes');
  } else if (upvoteCount >= 5 && rank[priority] < rank.Medium) {
    priority = 'Medium';
    reasons.push('5+ citizen upvotes');
  }

  if (!PRIORITIES.includes(priority)) {
    priority = 'Medium';
  }

  return {
    priority,
    reason: reasons.join(' + '),
  };
}

/**
 * Finds active complaints in the same category within a configured radius (km)
 * and time window (days) using deterministic bounding-box + Haversine filtering.
 */
async function findPotentialDuplicates({
  ComplaintModel,
  category,
  lat,
  lng,
  radiusKm = Number(process.env.DUPLICATE_RADIUS_KM || 0.5),
  windowDays = Number(process.env.DUPLICATE_WINDOW_DAYS || 30),
  excludeId = null,
}) {
  const sinceDate = new Date(Date.now() - windowDays * 24 * 60 * 60 * 1000);
  // Rough lat/lng degree delta for fast pre-filter (~1 deg lat = 111 km)
  const latDelta = radiusKm / 111 + 0.01;
  const lngDelta = radiusKm / (111 * Math.max(Math.cos((lat * Math.PI) / 180), 0.2)) + 0.01;

  const query = {
    isRemoved: false,
    category,
    status: { $ne: 'Closed' },
    createdAt: { $gte: sinceDate },
    'location.coordinates.lat': { $gte: lat - latDelta, $lte: lat + latDelta },
    'location.coordinates.lng': { $gte: lng - lngDelta, $lte: lng + lngDelta },
  };

  if (excludeId) {
    query._id = { $ne: excludeId };
  }

  const candidates = await ComplaintModel.find(query)
    .select('complaintId title category status location upvoteCount createdAt')
    .sort({ createdAt: -1 })
    .lean();

  const matches = [];
  for (const item of candidates) {
    const dist = calculateHaversineKm(
      lat,
      lng,
      item.location.coordinates.lat,
      item.location.coordinates.lng
    );
    if (dist <= radiusKm) {
      matches.push({
        ...item,
        distanceKm: dist,
      });
    }
  }

  matches.sort((a, b) => a.distanceKm - b.distanceKm);
  return matches;
}

/**
 * Generates a unique readable complaint ID like CL-2026-0001.
 */
async function generateComplaintId(ComplaintModel) {
  const year = new Date().getFullYear();
  const prefix = `CL-${year}-`;
  const latest = await ComplaintModel.findOne({
    complaintId: { $regex: `^${prefix}` },
  })
    .sort({ complaintId: -1 })
    .select('complaintId')
    .lean();

  let nextSeq = 1;
  if (latest && latest.complaintId) {
    const parts = latest.complaintId.split('-');
    const parsed = parseInt(parts[2], 10);
    if (!Number.isNaN(parsed)) {
      nextSeq = parsed + 1;
    }
  }
  return `${prefix}${String(nextSeq).padStart(4, '0')}`;
}

module.exports = {
  calculateHaversineKm,
  suggestDepartmentCode,
  evaluateAutoPriority,
  findPotentialDuplicates,
  generateComplaintId,
};
