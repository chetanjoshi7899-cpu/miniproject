const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const request = require('supertest');

process.env.USE_IN_MEMORY_DB = 'true';
process.env.JWT_SECRET = 'test_secret_civiclens_2026';
process.env.NODE_ENV = 'test';

let verificationToken = '';

const emailService = require('../src/utils/emailService');

emailService.sendEmail = async ({ html }) => {
  const match = html.match(/\/verify-email\?token=([a-f0-9]+)/);
  verificationToken = match ? match[1] : '';

  return { messageId: 'test-email' };
};

const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');
const { seedDatabase } = require('../src/seeds/seedData');
const {
  calculateHaversineKm,
  suggestDepartmentCode,
  evaluateAutoPriority,
} = require('../src/utils/rulesEngine');

let citizenToken = '';
let adminToken = '';
let staffToken = '';
let newCitizenId = '';
let createdComplaintMongoId = '';
let createdComplaintCode = '';
let createdFeedbackId = '';

test.before(async () => {
  await connectDB();
  await seedDatabase({ force: true });
});

test.after(async () => {
  await disconnectDB();
});

test('Rule Engine: Haversine distance, category mapping & deterministic priority', () => {
  const dist = calculateHaversineKm(12.9756, 77.6066, 12.9760, 77.6070);
  assert.ok(dist > 0 && dist < 0.2, `Expected small distance, got ${dist}`);

  assert.equal(suggestDepartmentCode('Road Potholes & Damaged Roads'), 'PWD-ROADS');
  assert.equal(suggestDepartmentCode('Broken Streetlights'), 'STREET-LIGHT');

  const p1 = evaluateAutoPriority({
    category: 'Public Park Maintenance',
    title: 'Trim grass',
    description: 'Overgrown lawn',
    upvoteCount: 0,
  });
  assert.equal(p1.priority, 'Low');

  const p2 = evaluateAutoPriority({
    category: 'Broken Streetlights',
    title: 'Live wire dangling on street pole',
    description: 'Immediate electrocution danger near school',
    upvoteCount: 2,
  });
  assert.equal(p2.priority, 'Critical');

  const p3 = evaluateAutoPriority({
    category: 'Public Park Maintenance',
    title: 'Bench repair',
    description: 'Needs paint',
    upvoteCount: 12,
  });
  assert.equal(p3.priority, 'High');
});

test('Auth & Dedicated Admin Login: Enforces password strength & separates Admin Portal auth', async () => {
  const weakRes = await request(app).post('/api/auth/register').send({
    name: 'Weak Pass',
    email: 'weak@example.com',
    password: 'short',
  });
  assert.equal(weakRes.statusCode, 400);

  const regRes = await request(app).post('/api/auth/register').send({
    name: 'Test Citizen',
    email: 'newcitizen@example.com',
    password: 'Password123',
    phone: '555-0190',
    address: 'Ward 9',
  });
  assert.equal(regRes.statusCode, 201);
assert.equal(regRes.body.emailVerificationRequired, true);
assert.ok(verificationToken, 'Verification email should contain a token');

const verifyRes = await request(app)
  .post('/api/auth/verify-email')
  .send({ token: verificationToken });

assert.equal(verifyRes.statusCode, 200);
assert.match(verifyRes.body.message, /verified successfully/i);

const newCitizen = await require('../src/models/User').findOne({
  email: 'newcitizen@example.com',
});

assert.ok(newCitizen);
assert.equal(newCitizen.isEmailVerified, true);
newCitizenId = newCitizen._id.toString();

  const citizenLogin = await request(app).post('/api/auth/login').send({
    email: 'citizen@civiclens.gov',
    password: 'Civic@123',
  });
  assert.equal(citizenLogin.statusCode, 200);
  citizenToken = citizenLogin.body.token;

  // Citizen cannot authenticate on Admin Portal login endpoint
  const citizenToAdminPortal = await request(app).post('/api/auth/admin/login').send({
    email: 'citizen@civiclens.gov',
    password: 'Civic@123',
  });
  assert.equal(citizenToAdminPortal.statusCode, 403);

  const adminLogin = await request(app).post('/api/auth/admin/login').send({
    email: 'admin@civiclens.gov',
    password: 'Civic@123',
  });
  assert.equal(adminLogin.statusCode, 200);
  assert.equal(adminLogin.body.user.role, 'admin');
  adminToken = adminLogin.body.token;

  const staffLogin = await request(app).post('/api/auth/login').send({
    email: 'staff.roads@civiclens.gov',
    password: 'Civic@123',
  });
  assert.equal(staffLogin.statusCode, 200);
  staffToken = staffLogin.body.token;
});

test('Authorization: Role-based guards block unauthorized backend access', async () => {
  const citizenToAdmin = await request(app)
    .get('/api/admin/analytics')
    .set('Authorization', `Bearer ${citizenToken}`);
  assert.equal(citizenToAdmin.statusCode, 403);

  const citizenExport = await request(app)
    .get('/api/admin/export/users')
    .set('Authorization', `Bearer ${citizenToken}`);
  assert.equal(citizenExport.statusCode, 403);

  const staffToAdmin = await request(app)
    .get('/api/admin/users')
    .set('Authorization', `Bearer ${staffToken}`);
  assert.equal(staffToAdmin.statusCode, 403);

  const citizenToStaff = await request(app)
    .get('/api/staff/tasks')
    .set('Authorization', `Bearer ${citizenToken}`);
  assert.equal(citizenToStaff.statusCode, 403);
});

test('User Profile, Password Change & Activity History', async () => {
  const profRes = await request(app)
    .patch('/api/auth/profile')
    .set('Authorization', `Bearer ${citizenToken}`)
    .send({ name: 'Aarav Mehta Updated', phone: '+1-555-8888', address: 'Ward 12 Updated' });
  assert.equal(profRes.statusCode, 200);
  assert.equal(profRes.body.user.name, 'Aarav Mehta Updated');

  const badPw = await request(app)
    .patch('/api/auth/change-password')
    .set('Authorization', `Bearer ${citizenToken}`)
    .send({ currentPassword: 'WrongPassword1', newPassword: 'NewPassword123' });
  assert.equal(badPw.statusCode, 401);

  const okPw = await request(app)
    .patch('/api/auth/change-password')
    .set('Authorization', `Bearer ${citizenToken}`)
    .send({ currentPassword: 'Civic@123', newPassword: 'NewPassword123' });
  assert.equal(okPw.statusCode, 200);

  // Restore original password so remaining tests remain consistent
  const restorePw = await request(app)
    .patch('/api/auth/change-password')
    .set('Authorization', `Bearer ${citizenToken}`)
    .send({ currentPassword: 'NewPassword123', newPassword: 'Civic@123' });
  assert.equal(restorePw.statusCode, 200);

  const actRes = await request(app)
    .get('/api/auth/activity')
    .set('Authorization', `Bearer ${citizenToken}`);
  assert.equal(actRes.statusCode, 200);
  assert.ok(actRes.body.activities.length >= 2);
});

test('Citizen Workflow: Submit complaint, detect duplicate, upvote, and comment', async () => {
  const sampleImage = path.join(__dirname, '..', 'uploads', 'demo-pothole-before.svg');
  assert.ok(fs.existsSync(sampleImage), 'Demo asset missing');

  const createRes = await request(app)
    .post('/api/complaints')
    .set('Authorization', `Bearer ${citizenToken}`)
    .field('title', 'Deep pothole near Halasuru Lake Gate')
    .field('description', 'Large water-filled pothole causing accidents for cyclists and cars.')
    .field('category', 'Road Potholes & Damaged Roads')
    .field('address', 'Halasuru Lake Road')
    .field('ward', 'Ward 7')
    .field('lat', '12.9791')
    .field('lng', '77.6192');

  assert.equal(createRes.statusCode, 201);
  createdComplaintMongoId = createRes.body.complaint._id;
  createdComplaintCode = createRes.body.complaint.complaintId;
  assert.match(createdComplaintCode, /^CL-\d{4}-\d{4}$/);
  assert.equal(createRes.body.complaint.priority, 'High');

  const dupRes = await request(app)
    .get('/api/complaints/check-duplicates')
    .set('Authorization', `Bearer ${citizenToken}`)
    .query({
      category: 'Road Potholes & Damaged Roads',
      lat: '12.9793',
      lng: '77.6194',
    });
  assert.equal(dupRes.statusCode, 200);
  assert.ok(dupRes.body.duplicates.some((d) => d.complaintId === createdComplaintCode));

  const upvoteRes = await request(app)
    .post(`/api/complaints/${createdComplaintMongoId}/upvote`)
    .set('Authorization', `Bearer ${citizenToken}`);
  assert.equal(upvoteRes.statusCode, 200);
  assert.equal(upvoteRes.body.upvoteCount, 1);
  assert.equal(upvoteRes.body.hasUpvoted, true);

  const commentRes = await request(app)
    .post(`/api/complaints/${createdComplaintMongoId}/comments`)
    .set('Authorization', `Bearer ${citizenToken}`)
    .send({ message: 'Please prioritize before monsoon rains worsen it.' });
  assert.equal(commentRes.statusCode, 201);
});

test('Admin & Staff Workflow: Assign, update progress, resolve & verify history', async () => {
  const [deptRes, staffRes] = await Promise.all([
    request(app).get('/api/admin/departments').set('Authorization', `Bearer ${adminToken}`),
    request(app).get('/api/admin/staff').set('Authorization', `Bearer ${adminToken}`),
  ]);
  const roadsDept = deptRes.body.departments.find((d) => d.code === 'PWD-ROADS');
  const roadsStaff = staffRes.body.staff.find((s) => s.employeeId === 'EMP-RD-101');
  assert.ok(roadsDept && roadsStaff);

  const assignRes = await request(app)
    .patch(`/api/admin/complaints/${createdComplaintMongoId}/assign`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      departmentId: roadsDept._id,
      staffId: roadsStaff._id,
      officialRemarks: 'Dispatched to Roads Zone A engineer.',
    });
  assert.equal(assignRes.statusCode, 200);
  assert.equal(assignRes.body.complaint.status, 'Assigned');

  const tasksRes = await request(app)
    .get('/api/staff/tasks')
    .set('Authorization', `Bearer ${staffToken}`);
  assert.equal(tasksRes.statusCode, 200);
  assert.ok(tasksRes.body.complaints.some((c) => c._id === createdComplaintMongoId));

  const staffUpdateRes = await request(app)
    .patch(`/api/staff/tasks/${createdComplaintMongoId}`)
    .set('Authorization', `Bearer ${staffToken}`)
    .field('status', 'Resolved')
    .field('remarks', 'Pothole filled and compacted with asphalt.');
  assert.equal(staffUpdateRes.statusCode, 200);
  assert.equal(staffUpdateRes.body.complaint.status, 'Resolved');

  const trackRes = await request(app).get(`/api/complaints/${createdComplaintCode}`);
  assert.equal(trackRes.statusCode, 200);
  assert.ok(trackRes.body.history.length >= 3);
});

test('Admin User CRUD, Block/Unblock, Feedback Management, Audit Logs & CSV Export', async () => {
  // Search, filter & sort users
  const listRes = await request(app)
    .get('/api/admin/users')
    .set('Authorization', `Bearer ${adminToken}`)
    .query({ role: 'citizen', search: 'newcitizen@example.com', sort: 'name_asc' });
  assert.equal(listRes.statusCode, 200);
  assert.equal(listRes.body.users.length, 1);

  // View user details
  const detailRes = await request(app)
    .get(`/api/admin/users/${newCitizenId}`)
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(detailRes.statusCode, 200);
  assert.equal(detailRes.body.user.email, 'newcitizen@example.com');

  // Edit user
  const editRes = await request(app)
    .patch(`/api/admin/users/${newCitizenId}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ name: 'Edited Citizen Name', phone: '555-9999' });
  assert.equal(editRes.statusCode, 200);
  assert.equal(editRes.body.user.name, 'Edited Citizen Name');

  // Block user & verify login rejected
  const blockRes = await request(app)
    .patch(`/api/admin/users/${newCitizenId}/toggle-status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ reason: 'Policy violation test' });
  assert.equal(blockRes.statusCode, 200);
  assert.equal(blockRes.body.user.isActive, false);

  const blockedLogin = await request(app).post('/api/auth/login').send({
    email: 'newcitizen@example.com',
    password: 'Password123',
  });
  assert.equal(blockedLogin.statusCode, 403);

  // Delete user
  const delRes = await request(app)
    .delete(`/api/admin/users/${newCitizenId}`)
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(delRes.statusCode, 200);

  // Feedback submission + Admin review
  const contactRes = await request(app).post('/api/contact').send({
    name: 'Civic Partner',
    email: 'partner@city.org',
    type: 'Feedback',
    rating: 5,
    subject: 'Ward collaboration',
    message: 'We would like to onboard Ward 14 volunteer coordinators.',
  });
  assert.equal(contactRes.statusCode, 201);
  createdFeedbackId = contactRes.body.contactMessage._id;

  const fbUpdate = await request(app)
    .patch(`/api/admin/contact-messages/${createdFeedbackId}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'Resolved', adminNotes: 'Scheduled onboarding call.' });
  assert.equal(fbUpdate.statusCode, 200);
  assert.equal(fbUpdate.body.contactMessage.status, 'Resolved');

  // Audit logs & CSV Export
  const auditRes = await request(app)
    .get('/api/admin/activities')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(auditRes.statusCode, 200);
  assert.ok(auditRes.body.activities.length >= 5);

  const exportRes = await request(app)
    .get('/api/admin/export/complaints')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(exportRes.statusCode, 200);
  assert.match(exportRes.headers['content-type'], /text\/csv/);
  assert.ok(exportRes.text.includes('Complaint ID,Title,Category'));
});
