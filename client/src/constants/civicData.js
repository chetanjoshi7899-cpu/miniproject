export const CATEGORIES = [
  'Road Potholes & Damaged Roads',
  'Garbage Accumulation & Sanitation',
  'Water Leakage & Drainage',
  'Broken Streetlights',
  'Damaged Public Infrastructure',
  'Traffic Signal Problems',
  'Public Park Maintenance',
  'Other Civic Issues',
];

export const COMPLAINT_STATUSES = [
  'Submitted',
  'Under Review',
  'Assigned',
  'In Progress',
  'Resolved',
  'Closed',
];

export const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export const CATEGORY_DEPARTMENT_HINTS = {
  'Road Potholes & Damaged Roads': 'Public Works & Roads Department',
  'Garbage Accumulation & Sanitation': 'Sanitation & Solid Waste Management',
  'Water Leakage & Drainage': 'Water Supply & Drainage Authority',
  'Broken Streetlights': 'Street Lighting & Electrical Division',
  'Damaged Public Infrastructure': 'Civic Infrastructure & Maintenance',
  'Traffic Signal Problems': 'Traffic Systems & Signals Wing',
  'Public Park Maintenance': 'Parks & Urban Recreation Department',
  'Other Civic Issues': 'General Civic Grievance Cell',
};

export const STATUS_STYLES = {
  Submitted: 'bg-amber-50 text-amber-800 border-amber-200',
  'Under Review': 'bg-orange-50 text-orange-800 border-orange-200',
  Assigned: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  'In Progress': 'bg-teal-50 text-teal-800 border-teal-200',
  Resolved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Closed: 'bg-slate-100 text-slate-700 border-slate-300',
};

export const PRIORITY_STYLES = {
  Low: 'bg-slate-100 text-slate-700 border-slate-200',
  Medium: 'bg-sky-50 text-sky-800 border-sky-200',
  High: 'bg-orange-50 text-orange-800 border-orange-200',
  Critical: 'bg-red-50 text-red-800 border-red-200',
};

export const DEFAULT_MAP_CENTER = [12.974, 77.599];
