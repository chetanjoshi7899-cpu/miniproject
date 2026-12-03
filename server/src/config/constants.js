const CATEGORIES = [
  'Road Potholes & Damaged Roads',
  'Garbage Accumulation & Sanitation',
  'Water Leakage & Drainage',
  'Broken Streetlights',
  'Damaged Public Infrastructure',
  'Traffic Signal Problems',
  'Public Park Maintenance',
  'Other Civic Issues',
];

const COMPLAINT_STATUSES = [
  'Submitted',
  'Under Review',
  'Assigned',
  'In Progress',
  'Resolved',
  'Closed',
];

const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

const USER_ROLES = ['citizen', 'admin', 'staff'];

/**
 * Deterministic rule mapping each complaint category to a default department code
 * and baseline priority level. No AI/ML used.
 */
const CATEGORY_DEPARTMENT_MAP = {
  'Road Potholes & Damaged Roads': {
    departmentCode: 'PWD-ROADS',
    basePriority: 'Medium',
  },
  'Garbage Accumulation & Sanitation': {
    departmentCode: 'SANITATION',
    basePriority: 'Medium',
  },
  'Water Leakage & Drainage': {
    departmentCode: 'WATER-DRAIN',
    basePriority: 'High',
  },
  'Broken Streetlights': {
    departmentCode: 'STREET-LIGHT',
    basePriority: 'Medium',
  },
  'Damaged Public Infrastructure': {
    departmentCode: 'CIVIC-INFRA',
    basePriority: 'Medium',
  },
  'Traffic Signal Problems': {
    departmentCode: 'TRAFFIC-SYS',
    basePriority: 'High',
  },
  'Public Park Maintenance': {
    departmentCode: 'PARKS-REC',
    basePriority: 'Low',
  },
  'Other Civic Issues': {
    departmentCode: 'GEN-GRIEVANCE',
    basePriority: 'Low',
  },
};

const CRITICAL_KEYWORDS = [
  'live wire',
  'electrocution',
  'sinkhole',
  'collapsed',
  'bridge crack',
  'major flood',
  'sewage overflow',
  'burst main',
  'signal out',
  'accident hazard',
];

const HIGH_KEYWORDS = [
  'flooding',
  'deep pothole',
  'blocked drain',
  'no water',
  'dark street',
  'open manhole',
  'broken pipe',
  'overflowing',
  'hospital',
  'school zone',
];

module.exports = {
  CATEGORIES,
  COMPLAINT_STATUSES,
  PRIORITIES,
  USER_ROLES,
  CATEGORY_DEPARTMENT_MAP,
  CRITICAL_KEYWORDS,
  HIGH_KEYWORDS,
};
