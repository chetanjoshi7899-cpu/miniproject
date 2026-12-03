require('dotenv').config();
const User = require('../models/User');
const Department = require('../models/Department');
const Staff = require('../models/Staff');
const Complaint = require('../models/Complaint');
const ComplaintHistory = require('../models/ComplaintHistory');
const Comment = require('../models/Comment');
const Upvote = require('../models/Upvote');
const Notification = require('../models/Notification');
const ContactMessage = require('../models/ContactMessage');
const ActivityLog = require('../models/ActivityLog');
const { connectDB, disconnectDB } = require('../config/db');
const { ensureDemoImages } = require('./demoAssets');

async function seedDatabase({ force = false } = {}) {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0 && !force) {
    console.log('Database already has data; skipping seed.');
    return;
  }

  if (force) {
    await Promise.all([
      User.deleteMany({}),
      Department.deleteMany({}),
      Staff.deleteMany({}),
      Complaint.deleteMany({}),
      ComplaintHistory.deleteMany({}),
      Comment.deleteMany({}),
      Upvote.deleteMany({}),
      Notification.deleteMany({}),
      ContactMessage.deleteMany({}),
      ActivityLog.deleteMany({}),
    ]);
  }

  ensureDemoImages();

  // 1. Create Departments
  const departmentsData = [
    {
      name: 'Public Works & Roads Department',
      code: 'PWD-ROADS',
      description: 'Maintains city roads, resurfacing, pothole repairs, and footpaths.',
      categoriesHandled: ['Road Potholes & Damaged Roads'],
      contactEmail: 'roads@civiclens.gov',
      contactPhone: '+1-555-0101',
    },
    {
      name: 'Sanitation & Solid Waste Management',
      code: 'SANITATION',
      description: 'Handles waste collection, street cleaning, and public hygiene.',
      categoriesHandled: ['Garbage Accumulation & Sanitation'],
      contactEmail: 'sanitation@civiclens.gov',
      contactPhone: '+1-555-0102',
    },
    {
      name: 'Water Supply & Drainage Authority',
      code: 'WATER-DRAIN',
      description: 'Repairs water pipeline leaks, storm drains, and sewage lines.',
      categoriesHandled: ['Water Leakage & Drainage'],
      contactEmail: 'water@civiclens.gov',
      contactPhone: '+1-555-0103',
    },
    {
      name: 'Street Lighting & Electrical Division',
      code: 'STREET-LIGHT',
      description: 'Maintains public streetlights, poles, and electrical safety.',
      categoriesHandled: ['Broken Streetlights'],
      contactEmail: 'lighting@civiclens.gov',
      contactPhone: '+1-555-0104',
    },
    {
      name: 'Civic Infrastructure & Maintenance',
      code: 'CIVIC-INFRA',
      description: 'Repairs public buildings, bus shelters, railings, and benches.',
      categoriesHandled: ['Damaged Public Infrastructure'],
      contactEmail: 'infra@civiclens.gov',
      contactPhone: '+1-555-0105',
    },
    {
      name: 'Traffic Systems & Signals Wing',
      code: 'TRAFFIC-SYS',
      description: 'Manages intersection signals, road signage, and pedestrian crossings.',
      categoriesHandled: ['Traffic Signal Problems'],
      contactEmail: 'traffic@civiclens.gov',
      contactPhone: '+1-555-0106',
    },
    {
      name: 'Parks & Urban Recreation Department',
      code: 'PARKS-REC',
      description: 'Maintains municipal parks, playgrounds, and green spaces.',
      categoriesHandled: ['Public Park Maintenance'],
      contactEmail: 'parks@civiclens.gov',
      contactPhone: '+1-555-0107',
    },
    {
      name: 'General Civic Grievance Cell',
      code: 'GEN-GRIEVANCE',
      description: 'Handles general municipal issues and multi-department escalations.',
      categoriesHandled: ['Other Civic Issues'],
      contactEmail: 'grievance@civiclens.gov',
      contactPhone: '+1-555-0108',
    },
  ];

  const departments = await Department.insertMany(departmentsData);
  const deptByCode = Object.fromEntries(departments.map((d) => [d.code, d]));

  // 2. Create Users (Admin, Staff, Citizens)
  const demoPass = await User.hashPassword('Civic@123');

  const adminUser = await User.create({
    name: 'Elena Vance (Commissioner)',
    email: 'admin@civiclens.gov',
    passwordHash: demoPass,
    phone: '+1-555-0001',
    address: 'City Hall Municipal Plaza',
    role: 'admin',
  });

  const staffUsers = await User.insertMany([
    {
      name: 'Rajesh Sharma',
      email: 'staff.roads@civiclens.gov',
      passwordHash: demoPass,
      phone: '+1-555-0201',
      address: 'Zone A Engineering Depot',
      role: 'staff',
    },
    {
      name: 'Maya Lin',
      email: 'staff.water@civiclens.gov',
      passwordHash: demoPass,
      phone: '+1-555-0202',
      address: 'Central Water Works Yard',
      role: 'staff',
    },
    {
      name: 'David Morales',
      email: 'staff.sanitation@civiclens.gov',
      passwordHash: demoPass,
      phone: '+1-555-0203',
      address: 'Sector 4 Sanitation Hub',
      role: 'staff',
    },
  ]);

  const staffProfiles = await Staff.insertMany([
    {
      user: staffUsers[0]._id,
      department: deptByCode['PWD-ROADS']._id,
      employeeId: 'EMP-RD-101',
      designation: 'Senior Road Engineer',
      phone: '+1-555-0201',
    },
    {
      user: staffUsers[1]._id,
      department: deptByCode['WATER-DRAIN']._id,
      employeeId: 'EMP-WT-204',
      designation: 'Hydraulic Field Inspector',
      phone: '+1-555-0202',
    },
    {
      user: staffUsers[2]._id,
      department: deptByCode['SANITATION']._id,
      employeeId: 'EMP-SN-309',
      designation: 'Sanitation Supervisor',
      phone: '+1-555-0203',
    },
  ]);

  const citizens = await User.insertMany([
    {
      name: 'Aarav Mehta',
      email: 'citizen@civiclens.gov',
      passwordHash: demoPass,
      phone: '+1-555-1001',
      address: '42 MG Road, Ward 12',
      role: 'citizen',
    },
    {
      name: 'Priya Nair',
      email: 'priya@civiclens.gov',
      passwordHash: demoPass,
      phone: '+1-555-1002',
      address: '18 Indiranagar 2nd Stage, Ward 8',
      role: 'citizen',
    },
    {
      name: 'Liam Carter',
      email: 'liam@civiclens.gov',
      passwordHash: demoPass,
      phone: '+1-555-1003',
      address: '7 Parkview Terrace, Ward 5',
      role: 'citizen',
    },
  ]);

  const now = Date.now();
  const daysAgo = (d) => new Date(now - d * 24 * 60 * 60 * 1000);

  // 3. Create Realistic Geo-located Complaints (Bengaluru / Central City Demo Coordinates)
  const complaintsSeed = [
    {
      complaintId: 'CL-2026-0001',
      title: 'Deep pothole near MG Road Metro Junction causing traffic bottlenecks',
      description:
        'A 3-foot wide deep pothole has formed right after the pedestrian crossing on MG Road. Two-wheelers are swerving dangerously during evening rush hour.',
      category: 'Road Potholes & Damaged Roads',
      location: {
        address: 'MG Road & Brigade Junction, Central Business District',
        ward: 'Ward 12',
        coordinates: { lat: 12.9756, lng: 77.6066 },
      },
      beforeImages: [{ url: '/uploads/demo-pothole-before.svg', filename: 'demo-pothole-before.svg' }],
      afterImages: [{ url: '/uploads/demo-pothole-after.svg', filename: 'demo-pothole-after.svg' }],
      status: 'Resolved',
      priority: 'High',
      priorityReason: 'Category baseline (Medium) + High urgency keyword: "deep pothole"',
      citizen: citizens[0]._id,
      suggestedDepartment: deptByCode['PWD-ROADS']._id,
      assignedDepartment: deptByCode['PWD-ROADS']._id,
      assignedStaff: staffProfiles[0]._id,
      officialRemarks: 'Hot-mix asphalt resurfacing completed and road opened to traffic.',
      upvoteCount: 14,
      createdAt: daysAgo(12),
      resolvedAt: daysAgo(2),
    },
    {
      complaintId: 'CL-2026-0002',
      title: 'Burst water main leaking continuously on Nehru Nagar 3rd Cross',
      description:
        'Clean drinking water is gushing from an underground supply pipe near House #19. Flooding has reached the adjacent school zone.',
      category: 'Water Leakage & Drainage',
      location: {
        address: 'Nehru Nagar 3rd Cross, Near Public High School',
        ward: 'Ward 8',
        coordinates: { lat: 12.9812, lng: 77.5946 },
      },
      beforeImages: [{ url: '/uploads/demo-waterleak-before.svg', filename: 'demo-waterleak-before.svg' }],
      afterImages: [],
      status: 'In Progress',
      priority: 'Critical',
      priorityReason: 'Critical hazard keyword: "burst main"',
      citizen: citizens[0]._id,
      suggestedDepartment: deptByCode['WATER-DRAIN']._id,
      assignedDepartment: deptByCode['WATER-DRAIN']._id,
      assignedStaff: staffProfiles[1]._id,
      officialRemarks: 'Valve isolated; excavation crew replacing fractured 6-inch cast iron joint.',
      upvoteCount: 22,
      createdAt: daysAgo(4),
    },
    {
      complaintId: 'CL-2026-0003',
      title: 'Overflowing garbage bins at Sector 4 Market Corner',
      description:
        'Uncollected municipal waste has accumulated for 4 days outside the vegetable market, causing foul odor and stray animal menace.',
      category: 'Garbage Accumulation & Sanitation',
      location: {
        address: 'Sector 4 Market Corner, Main Bazaar Street',
        ward: 'Ward 5',
        coordinates: { lat: 12.9688, lng: 77.6124 },
      },
      beforeImages: [{ url: '/uploads/demo-garbage-before.svg', filename: 'demo-garbage-before.svg' }],
      afterImages: [{ url: '/uploads/demo-garbage-after.svg', filename: 'demo-garbage-after.svg' }],
      status: 'Closed',
      priority: 'High',
      priorityReason: 'High urgency keyword: "overflowing"',
      citizen: citizens[1]._id,
      suggestedDepartment: deptByCode['SANITATION']._id,
      assignedDepartment: deptByCode['SANITATION']._id,
      assignedStaff: staffProfiles[2]._id,
      officialRemarks: 'Waste cleared, dual-bin compactor placed, and daily 7 AM pickup restored.',
      upvoteCount: 11,
      createdAt: daysAgo(18),
      resolvedAt: daysAgo(14),
    },
    {
      complaintId: 'CL-2026-0004',
      title: 'Five consecutive streetlights out along Station Avenue',
      description:
        'Poles #38 through #42 on Station Avenue are completely dark after dusk, creating safety hazards for commuters walking from the railway station.',
      category: 'Broken Streetlights',
      location: {
        address: 'Station Avenue, Poles #38-#42',
        ward: 'Ward 10',
        coordinates: { lat: 12.9781, lng: 77.5728 },
      },
      beforeImages: [{ url: '/uploads/demo-streetlight-before.svg', filename: 'demo-streetlight-before.svg' }],
      afterImages: [],
      status: 'Assigned',
      priority: 'High',
      priorityReason: 'Category baseline (Medium) + High urgency keyword: "dark street"',
      citizen: citizens[1]._id,
      suggestedDepartment: deptByCode['STREET-LIGHT']._id,
      assignedDepartment: deptByCode['STREET-LIGHT']._id,
      assignedStaff: null,
      officialRemarks: 'Feeder timer fault identified; electrical maintenance van scheduled.',
      upvoteCount: 9,
      createdAt: daysAgo(3),
    },
    {
      complaintId: 'CL-2026-0005',
      title: 'Traffic signal stuck on red at Richmond Circle East',
      description:
        'The eastbound traffic signal controller has been frozen on red for 3 hours, causing severe gridlock on connecting arterial roads.',
      category: 'Traffic Signal Problems',
      location: {
        address: 'Richmond Circle Eastbound Intersection',
        ward: 'Ward 12',
        coordinates: { lat: 12.9662, lng: 77.5998 },
      },
      beforeImages: [],
      afterImages: [],
      status: 'Under Review',
      priority: 'High',
      priorityReason: 'Category baseline (High)',
      citizen: citizens[2]._id,
      suggestedDepartment: deptByCode['TRAFFIC-SYS']._id,
      assignedDepartment: null,
      assignedStaff: null,
      officialRemarks: 'Traffic control team alerted for immediate inspection.',
      upvoteCount: 7,
      createdAt: daysAgo(1),
    },
    {
      complaintId: 'CL-2026-0006',
      title: 'Broken wooden benches and overgrown weeds in Cubbon Park North Trail',
      description:
        'Three public seating benches near the jogging track have splintered planks and pathways need trimming after recent rains.',
      category: 'Public Park Maintenance',
      location: {
        address: 'Cubbon Park North Jogging Trail',
        ward: 'Ward 11',
        coordinates: { lat: 12.9764, lng: 77.5929 },
      },
      beforeImages: [],
      afterImages: [],
      status: 'Submitted',
      priority: 'Low',
      priorityReason: 'Category baseline (Low)',
      citizen: citizens[0]._id,
      suggestedDepartment: deptByCode['PARKS-REC']._id,
      assignedDepartment: null,
      assignedStaff: null,
      officialRemarks: '',
      upvoteCount: 3,
      createdAt: daysAgo(1),
    },
    {
      complaintId: 'CL-2026-0007',
      title: 'Damaged concrete bus shelter roof at Indiranagar 100ft Road',
      description:
        'Corrugated roof sheets on the northbound bus shelter are loose and hanging over the waiting area, posing danger during windy weather.',
      category: 'Damaged Public Infrastructure',
      location: {
        address: 'Indiranagar 100ft Road Bus Stop',
        ward: 'Ward 8',
        coordinates: { lat: 12.9719, lng: 77.6412 },
      },
      beforeImages: [],
      afterImages: [],
      status: 'Assigned',
      priority: 'Medium',
      priorityReason: 'Category baseline (Medium)',
      citizen: citizens[2]._id,
      suggestedDepartment: deptByCode['CIVIC-INFRA']._id,
      assignedDepartment: deptByCode['PWD-ROADS']._id,
      assignedStaff: staffProfiles[0]._id,
      officialRemarks: 'Assigned to field engineer for structural bracing inspection.',
      upvoteCount: 6,
      createdAt: daysAgo(5),
    },
  ];

  const createdComplaints = await Complaint.insertMany(complaintsSeed);

  // 4. Create ComplaintHistory entries
  const historyRows = [];
  for (const c of createdComplaints) {
    historyRows.push({
      complaint: c._id,
      previousStatus: null,
      newStatus: 'Submitted',
      updatedBy: c.citizen,
      updatedByName: citizens.find((u) => u._id.equals(c.citizen))?.name || 'Citizen',
      updatedByRole: 'citizen',
      remarks: 'Complaint registered on CivicLens portal.',
      createdAt: c.createdAt,
    });

    if (['Under Review', 'Assigned', 'In Progress', 'Resolved', 'Closed'].includes(c.status)) {
      historyRows.push({
        complaint: c._id,
        previousStatus: 'Submitted',
        newStatus: 'Under Review',
        updatedBy: adminUser._id,
        updatedByName: adminUser.name,
        updatedByRole: 'admin',
        remarks: 'Verified location and photographic evidence.',
        createdAt: new Date(c.createdAt.getTime() + 3600 * 1000 * 4),
      });
    }
    if (['Assigned', 'In Progress', 'Resolved', 'Closed'].includes(c.status)) {
      historyRows.push({
        complaint: c._id,
        previousStatus: 'Under Review',
        newStatus: 'Assigned',
        updatedBy: adminUser._id,
        updatedByName: adminUser.name,
        updatedByRole: 'admin',
        remarks: 'Assigned to responsible municipal department and field officer.',
        createdAt: new Date(c.createdAt.getTime() + 3600 * 1000 * 12),
      });
    }
    if (['In Progress', 'Resolved', 'Closed'].includes(c.status)) {
      historyRows.push({
        complaint: c._id,
        previousStatus: 'Assigned',
        newStatus: 'In Progress',
        updatedBy: staffUsers[0]._id,
        updatedByName: staffUsers[0].name,
        updatedByRole: 'staff',
        remarks: 'Field inspection completed; repair crew mobilized on site.',
        createdAt: new Date(c.createdAt.getTime() + 3600 * 1000 * 30),
      });
    }
    if (['Resolved', 'Closed'].includes(c.status)) {
      historyRows.push({
        complaint: c._id,
        previousStatus: 'In Progress',
        newStatus: 'Resolved',
        updatedBy: staffUsers[0]._id,
        updatedByName: staffUsers[0].name,
        updatedByRole: 'staff',
        remarks: c.officialRemarks || 'Issue resolved and completion photos uploaded.',
        createdAt: c.resolvedAt || daysAgo(2),
      });
    }
    if (c.status === 'Closed') {
      historyRows.push({
        complaint: c._id,
        previousStatus: 'Resolved',
        newStatus: 'Closed',
        updatedBy: adminUser._id,
        updatedByName: adminUser.name,
        updatedByRole: 'admin',
        remarks: 'Quality audit passed. Ticket officially closed.',
        createdAt: daysAgo(1),
      });
    }
  }
  await ComplaintHistory.insertMany(historyRows);

  // 5. Comments
  await Comment.insertMany([
    {
      complaint: createdComplaints[0]._id,
      author: citizens[1]._id,
      authorName: citizens[1].name,
      authorRole: 'citizen',
      message: 'Confirmed, this pothole damaged two car tires yesterday evening.',
      isOfficial: false,
    },
    {
      complaint: createdComplaints[0]._id,
      author: staffUsers[0]._id,
      authorName: staffUsers[0].name,
      authorRole: 'staff',
      message: 'Repair completed using cold-laid bituminous mix and compacted with roller.',
      isOfficial: true,
    },
    {
      complaint: createdComplaints[1]._id,
      author: staffUsers[1]._id,
      authorName: staffUsers[1].name,
      authorRole: 'staff',
      message: 'Sub-valve shut off temporarily; replacement flange arriving at 2 PM.',
      isOfficial: true,
    },
  ]);

  // 6. Upvotes for demo citizen
  await Upvote.insertMany([
    { complaint: createdComplaints[1]._id, user: citizens[0]._id },
    { complaint: createdComplaints[2]._id, user: citizens[0]._id },
    { complaint: createdComplaints[3]._id, user: citizens[0]._id },
  ]);

  // 7. Notifications for demo citizen & staff
  await Notification.insertMany([
    {
      recipient: citizens[0]._id,
      complaint: createdComplaints[0]._id,
      complaintCode: createdComplaints[0].complaintId,
      title: `Complaint ${createdComplaints[0].complaintId} Resolved`,
      message: 'PWD Roads team uploaded completion photos and marked the pothole repair as Resolved.',
      type: 'resolution',
      isRead: false,
    },
    {
      recipient: citizens[0]._id,
      complaint: createdComplaints[1]._id,
      complaintCode: createdComplaints[1].complaintId,
      title: `Work In Progress on ${createdComplaints[1].complaintId}`,
      message: 'Maya Lin commented: "Sub-valve shut off temporarily; replacement flange arriving at 2 PM."',
      type: 'comment',
      isRead: false,
    },
    {
      recipient: staffUsers[0]._id,
      complaint: createdComplaints[6]._id,
      complaintCode: createdComplaints[6].complaintId,
      title: `New Task Assigned: ${createdComplaints[6].complaintId}`,
      message: 'You have been assigned "Damaged concrete bus shelter roof at Indiranagar 100ft Road".',
      type: 'assignment',
      isRead: false,
    },
  ]);

  // 8. Seed Contact & Feedback Messages
  await ContactMessage.insertMany([
    {
      name: 'Priya Nair',
      email: 'priya@civiclens.gov',
      type: 'Feedback',
      rating: 5,
      subject: 'Fast turnaround on Sector 4 Market garbage cleanup',
      message: 'Thank you to the Sanitation team for clearing the waste pile within 48 hours and uploading completion proof.',
      status: 'Resolved',
      adminNotes: 'Shared positive feedback with Sanitation Division.',
      respondedBy: adminUser._id,
      respondedAt: daysAgo(3),
    },
    {
      name: 'Rohan Kulkarni',
      email: 'rohan.k@neighborhood.org',
      type: 'Partnership',
      rating: 4,
      subject: 'Resident Welfare Association onboarding for Ward 14',
      message: 'Our RWA volunteers want to use CivicLens to log street lighting and drainage issues consistently.',
      status: 'New',
    },
    {
      name: 'Liam Carter',
      email: 'liam@civiclens.gov',
      type: 'Support',
      rating: 4,
      subject: 'Question about GPS accuracy near high-rise apartments',
      message: 'Could we add a reminder tip on the report form to drag the map pin if GPS drifts indoors?',
      status: 'In Review',
      adminNotes: 'Queued for next UX review.',
    },
  ]);

  // 9. Seed Initial Activity Logs
  await ActivityLog.insertMany([
    {
      actor: citizens[0]._id,
      actorName: citizens[0].name,
      actorRole: 'citizen',
      actionType: 'COMPLAINT_SUBMIT',
      targetType: 'Complaint',
      targetId: createdComplaints[0].complaintId,
      summary: `Submitted ${createdComplaints[0].complaintId}: ${createdComplaints[0].title}`,
      createdAt: daysAgo(12),
    },
    {
      actor: adminUser._id,
      actorName: adminUser.name,
      actorRole: 'admin',
      actionType: 'COMPLAINT_ASSIGN',
      targetType: 'Complaint',
      targetId: createdComplaints[1].complaintId,
      summary: `Assigned ${createdComplaints[1].complaintId} to Water Supply & Drainage Authority`,
      createdAt: daysAgo(3),
    },
    {
      actor: staffUsers[0]._id,
      actorName: staffUsers[0].name,
      actorRole: 'staff',
      actionType: 'COMPLAINT_STATUS_UPDATE',
      targetType: 'Complaint',
      targetId: createdComplaints[0].complaintId,
      summary: `Staff updated ${createdComplaints[0].complaintId} (In Progress → Resolved)`,
      createdAt: daysAgo(2),
    },
    {
      actor: adminUser._id,
      actorName: adminUser.name,
      actorRole: 'admin',
      actionType: 'ADMIN_LOGIN',
      targetType: 'User',
      targetId: adminUser._id,
      summary: 'Administrator authenticated via Admin Portal (admin@civiclens.gov)',
      createdAt: daysAgo(1),
    },
  ]);

  console.log('CivicLens demo data seeded successfully.');
}

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      await seedDatabase({ force: true });
      await disconnectDB();
      process.exit(0);
    } catch (err) {
      console.error('Seed failed:', err);
      process.exit(1);
    }
  })();
}

module.exports = { seedDatabase };
