const Complaint = require('../models/Complaint');
const Department = require('../models/Department');
const Staff = require('../models/Staff');
const User = require('../models/User');
const ComplaintHistory = require('../models/ComplaintHistory');
const Notification = require('../models/Notification');
const ContactMessage = require('../models/ContactMessage');
const ActivityLog = require('../models/ActivityLog');
const Comment = require('../models/Comment');
const Upvote = require('../models/Upvote');
const { COMPLAINT_STATUSES, PRIORITIES, CATEGORIES, USER_ROLES } = require('../config/constants');
const { logActivity } = require('../utils/activityLogger');

function csvEscape(val) {
  const str = val === null || val === undefined ? '' : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

exports.getDashboardAnalytics = async (_req, res, next) => {
  try {
    const activeFilter = { isRemoved: false };

    const [
      total,
      submitted,
      underReview,
      assigned,
      inProgress,
      resolved,
      closed,
      removedCount,
      byCategory,
      byPriority,
      byDepartment,
      monthlyRaw,
      totalUsers,
      activeUsers,
      inactiveUsers,
      usersByRole,
      totalDepartments,
      totalStaff,
      totalFeedback,
      newFeedback,
      recentActivities,
    ] = await Promise.all([
      Complaint.countDocuments(activeFilter),
      Complaint.countDocuments({ ...activeFilter, status: 'Submitted' }),
      Complaint.countDocuments({ ...activeFilter, status: 'Under Review' }),
      Complaint.countDocuments({ ...activeFilter, status: 'Assigned' }),
      Complaint.countDocuments({ ...activeFilter, status: 'In Progress' }),
      Complaint.countDocuments({ ...activeFilter, status: 'Resolved' }),
      Complaint.countDocuments({ ...activeFilter, status: 'Closed' }),
      Complaint.countDocuments({ isRemoved: true }),
      Complaint.aggregate([
        { $match: activeFilter },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Complaint.aggregate([
        { $match: activeFilter },
        { $group: { _id: '$priority', count: { $sum: 1 } } },
      ]),
      Complaint.aggregate([
        { $match: { ...activeFilter, assignedDepartment: { $ne: null } } },
        {
          $group: {
            _id: '$assignedDepartment',
            total: { $sum: 1 },
            resolved: {
              $sum: {
                $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0],
              },
            },
          },
        },
        {
          $lookup: {
            from: 'departments',
            localField: '_id',
            foreignField: '_id',
            as: 'dept',
          },
        },
        { $unwind: '$dept' },
        {
          $project: {
            name: '$dept.name',
            code: '$dept.code',
            total: 1,
            resolved: 1,
          },
        },
      ]),
      Complaint.aggregate([
        { $match: activeFilter },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            submitted: { $sum: 1 },
            resolved: {
              $sum: {
                $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0],
              },
            },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
        { $limit: 12 },
      ]),
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
      User.countDocuments({ isActive: false }),
      User.aggregate([
        { $group: { _id: '$role', count: { $sum: 1 } } },
      ]),
      Department.countDocuments({ isActive: true }),
      Staff.countDocuments(),
      ContactMessage.countDocuments(),
      ContactMessage.countDocuments({ status: 'New' }),
      ActivityLog.find().sort({ createdAt: -1 }).limit(15).lean(),
    ]);

    const statusDistribution = [
      { status: 'Submitted', count: submitted },
      { status: 'Under Review', count: underReview },
      { status: 'Assigned', count: assigned },
      { status: 'In Progress', count: inProgress },
      { status: 'Resolved', count: resolved },
      { status: 'Closed', count: closed },
    ];

    const citizenRoleObj = usersByRole.find((r) => r._id === 'citizen');

    res.json({
      summary: {
        total,
        pending: submitted + underReview + assigned,
        inProgress,
        resolved: resolved + closed,
        removedCount,
        totalUsers,
        activeUsers,
        inactiveUsers,
        totalCitizens: citizenRoleObj ? citizenRoleObj.count : 0,
        totalDepartments,
        totalStaff,
        totalFeedback,
        newFeedback,
      },
      statusDistribution,
      byCategory,
      byPriority,
      byDepartment,
      usersByRole,
      recentActivities,
      monthlyTrend: monthlyRaw.map((m) => ({
        label: `${m._id.year}-${String(m._id.month).padStart(2, '0')}`,
        submitted: m.submitted,
        resolved: m.resolved,
      })),
    });
  } catch (err) {
    next(err);
  }
};

exports.updateComplaintStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, priority, officialRemarks = '' } = req.body;

    const complaint = await Complaint.findById(id);
    if (!complaint || complaint.isRemoved) {
      return res.status(404).json({ message: 'Complaint not found.' });
    }

    if (status && !COMPLAINT_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Invalid complaint status.' });
    }
    if (priority && !PRIORITIES.includes(priority)) {
      return res.status(400).json({ message: 'Invalid priority level.' });
    }

    const previousStatus = complaint.status;
    const nextStatus = status || complaint.status;

    if (priority && priority !== complaint.priority) {
      complaint.priority = priority;
      complaint.priorityOverridden = true;
      complaint.priorityReason = `Manually set to ${priority} by Admin`;
    }

    if (officialRemarks.trim()) {
      complaint.officialRemarks = officialRemarks.trim();
    }

    complaint.status = nextStatus;
    if ((nextStatus === 'Resolved' || nextStatus === 'Closed') && !complaint.resolvedAt) {
      complaint.resolvedAt = new Date();
    }

    await complaint.save();

    if (status || officialRemarks.trim()) {
      await ComplaintHistory.create({
        complaint: complaint._id,
        previousStatus,
        newStatus: nextStatus,
        updatedBy: req.user._id,
        updatedByName: req.user.name,
        updatedByRole: req.user.role,
        remarks:
          officialRemarks.trim() ||
          (previousStatus !== nextStatus
            ? `Status updated from ${previousStatus} to ${nextStatus}`
            : 'Priority or remarks updated by Admin'),
      });
    }

    await Notification.create({
      recipient: complaint.citizen,
      complaint: complaint._id,
      complaintCode: complaint.complaintId,
      title: `Complaint ${complaint.complaintId} updated to ${nextStatus}`,
      message: officialRemarks.trim()
        ? `Status: ${nextStatus}. Official remark: ${officialRemarks.trim()}`
        : `Your complaint status changed from ${previousStatus} to ${nextStatus}.`,
      type: nextStatus === 'Resolved' ? 'resolution' : 'status_change',
    });

    await logActivity({
      actor: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      actionType: 'COMPLAINT_STATUS_UPDATE',
      targetType: 'Complaint',
      targetId: complaint.complaintId,
      summary: `Updated ${complaint.complaintId} (${previousStatus} → ${nextStatus}, Priority: ${complaint.priority})`,
      req,
    });

    const updated = await Complaint.findById(complaint._id)
      .populate('citizen', 'name email')
      .populate('assignedDepartment', 'name code')
      .populate('suggestedDepartment', 'name code')
      .populate({
        path: 'assignedStaff',
        select: 'employeeId designation user',
        populate: { path: 'user', select: 'name email' },
      });

    res.json({ message: 'Complaint updated successfully.', complaint: updated });
  } catch (err) {
    next(err);
  }
};

exports.assignComplaint = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { departmentId, staffId, officialRemarks = '' } = req.body;

    const complaint = await Complaint.findById(id);
    if (!complaint || complaint.isRemoved) {
      return res.status(404).json({ message: 'Complaint not found.' });
    }

    let dept = null;
    if (departmentId) {
      dept = await Department.findById(departmentId);
      if (!dept) {
        return res.status(404).json({ message: 'Selected department not found.' });
      }
      complaint.assignedDepartment = dept._id;
    }

    let staffMember = null;
    if (staffId) {
      staffMember = await Staff.findById(staffId).populate('user', 'name email');
      if (!staffMember) {
        return res.status(404).json({ message: 'Selected staff member not found.' });
      }
      complaint.assignedStaff = staffMember._id;
      if (!complaint.assignedDepartment) {
        complaint.assignedDepartment = staffMember.department;
      }
    }

    const previousStatus = complaint.status;
    if (['Submitted', 'Under Review'].includes(complaint.status)) {
      complaint.status = 'Assigned';
    }

    if (officialRemarks.trim()) {
      complaint.officialRemarks = officialRemarks.trim();
    }

    await complaint.save();

    const remarkParts = [];
    if (dept) remarkParts.push(`Assigned to ${dept.name}`);
    if (staffMember) remarkParts.push(`Staff: ${staffMember.user?.name || staffMember.employeeId}`);
    if (officialRemarks.trim()) remarkParts.push(officialRemarks.trim());

    await ComplaintHistory.create({
      complaint: complaint._id,
      previousStatus,
      newStatus: complaint.status,
      updatedBy: req.user._id,
      updatedByName: req.user.name,
      updatedByRole: req.user.role,
      remarks: remarkParts.join(' | ') || 'Complaint assigned by Admin.',
    });

    await Notification.create({
      recipient: complaint.citizen,
      complaint: complaint._id,
      complaintCode: complaint.complaintId,
      title: `Complaint ${complaint.complaintId} Assigned`,
      message: remarkParts.join(' — ') || 'Your complaint has been assigned to a department.',
      type: 'assignment',
    });

    if (staffMember?.user?._id) {
      await Notification.create({
        recipient: staffMember.user._id,
        complaint: complaint._id,
        complaintCode: complaint.complaintId,
        title: `New Task Assigned: ${complaint.complaintId}`,
        message: `You have been assigned "${complaint.title}" (${complaint.priority} priority).`,
        type: 'assignment',
      });
    }

    await logActivity({
      actor: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      actionType: 'COMPLAINT_ASSIGN',
      targetType: 'Complaint',
      targetId: complaint.complaintId,
      summary: `Assigned ${complaint.complaintId}: ${remarkParts.join(' | ') || 'Department updated'}`,
      req,
    });

    const updated = await Complaint.findById(complaint._id)
      .populate('citizen', 'name email')
      .populate('assignedDepartment', 'name code')
      .populate('suggestedDepartment', 'name code')
      .populate({
        path: 'assignedStaff',
        select: 'employeeId designation user',
        populate: { path: 'user', select: 'name email' },
      });

    res.json({ message: 'Assignment updated successfully.', complaint: updated });
  } catch (err) {
    next(err);
  }
};

exports.removeComplaint = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    if (!reason || reason.trim().length < 5) {
      return res.status(400).json({
        message: 'A clear removal reason (at least 5 characters) is required for audit compliance.',
      });
    }

    const complaint = await Complaint.findById(id);
    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found.' });
    }

    complaint.isRemoved = true;
    complaint.removalReason = reason.trim();
    complaint.removedBy = req.user._id;
    complaint.removedAt = new Date();
    await complaint.save();

    await Notification.create({
      recipient: complaint.citizen,
      complaint: complaint._id,
      complaintCode: complaint.complaintId,
      title: `Complaint ${complaint.complaintId} Removed`,
      message: `Removed by Administration. Reason: ${reason.trim()}`,
      type: 'removal',
    });

    await logActivity({
      actor: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      actionType: 'COMPLAINT_REMOVE',
      targetType: 'Complaint',
      targetId: complaint.complaintId,
      summary: `Removed ${complaint.complaintId} — Reason: ${reason.trim()}`,
      req,
    });

    res.json({ message: 'Complaint removed with audit reason.', complaint });
  } catch (err) {
    next(err);
  }
};

exports.getDepartments = async (_req, res, next) => {
  try {
    const departments = await Department.find().sort({ name: 1 }).lean();
    res.json({ departments });
  } catch (err) {
    next(err);
  }
};

exports.createDepartment = async (req, res, next) => {
  try {
    const { name, code, description = '', categoriesHandled = [], contactEmail = '', contactPhone = '' } = req.body;
    if (!name || !code) {
      return res.status(400).json({ message: 'Department name and code are required.' });
    }

    const validCategories = (Array.isArray(categoriesHandled) ? categoriesHandled : []).filter((c) =>
      CATEGORIES.includes(c)
    );

    const department = await Department.create({
      name: name.trim(),
      code: code.trim().toUpperCase(),
      description: description.trim(),
      categoriesHandled: validCategories,
      contactEmail: contactEmail.trim(),
      contactPhone: contactPhone.trim(),
    });

    await logActivity({
      actor: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      actionType: 'DEPARTMENT_MANAGE',
      targetType: 'Department',
      targetId: department.code,
      summary: `Created department ${department.name} (${department.code})`,
      req,
    });

    res.status(201).json({ message: 'Department created.', department });
  } catch (err) {
    next(err);
  }
};

exports.updateDepartment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, contactEmail, contactPhone, isActive, categoriesHandled } = req.body;
    const department = await Department.findById(id);
    if (!department) {
      return res.status(404).json({ message: 'Department not found.' });
    }

    if (name !== undefined) department.name = name.trim();
    if (description !== undefined) department.description = description.trim();
    if (contactEmail !== undefined) department.contactEmail = contactEmail.trim();
    if (contactPhone !== undefined) department.contactPhone = contactPhone.trim();
    if (isActive !== undefined) department.isActive = Boolean(isActive);
    if (Array.isArray(categoriesHandled)) {
      department.categoriesHandled = categoriesHandled.filter((c) => CATEGORIES.includes(c));
    }

    await department.save();

    await logActivity({
      actor: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      actionType: 'DEPARTMENT_MANAGE',
      targetType: 'Department',
      targetId: department.code,
      summary: `Updated department ${department.name} (${department.code})`,
      req,
    });

    res.json({ message: 'Department updated.', department });
  } catch (err) {
    next(err);
  }
};

exports.getStaffList = async (_req, res, next) => {
  try {
    const staff = await Staff.find()
      .populate('user', 'name email phone isActive')
      .populate('department', 'name code')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ staff });
  } catch (err) {
    next(err);
  }
};

exports.createStaff = async (req, res, next) => {
  try {
    const { name, email, password, departmentId, employeeId, designation = 'Field Officer', phone = '' } = req.body;
    if (!name || !email || !password || !departmentId || !employeeId) {
      return res.status(400).json({
        message: 'Name, email, password, department, and employee ID are required.',
      });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: 'Staff password must be at least 8 characters.' });
    }

    const department = await Department.findById(departmentId);
    if (!department) {
      return res.status(404).json({ message: 'Department not found.' });
    }

    const passwordHash = await User.hashPassword(password);
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      phone: phone.trim(),
      role: 'staff',
    });

    const staff = await Staff.create({
      user: user._id,
      department: department._id,
      employeeId: employeeId.trim().toUpperCase(),
      designation: designation.trim(),
      phone: phone.trim(),
    });

    await logActivity({
      actor: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      actionType: 'STAFF_MANAGE',
      targetType: 'Staff',
      targetId: staff.employeeId,
      summary: `Registered staff ${user.name} (${staff.employeeId}) in ${department.code}`,
      req,
    });

    const populated = await Staff.findById(staff._id)
      .populate('user', 'name email phone isActive')
      .populate('department', 'name code');

    res.status(201).json({ message: 'Staff member created.', staff: populated });
  } catch (err) {
    next(err);
  }
};

exports.getUsers = async (req, res, next) => {
  try {
    const { role, status, search, sort = 'newest' } = req.query;
    const filter = {};
    if (role && role !== 'All') filter.role = role;
    if (status === 'active') filter.isActive = true;
    if (status === 'inactive') filter.isActive = false;

    if (search && search.trim()) {
      const q = search.trim();
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
        { phone: { $regex: q, $options: 'i' } },
        { address: { $regex: q, $options: 'i' } },
      ];
    }

    const sortMap = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      name_asc: { name: 1 },
      name_desc: { name: -1 },
      role: { role: 1, name: 1 },
    };

    const users = await User.find(filter)
      .select('-passwordHash -resetToken -resetTokenExpires')
      .sort(sortMap[sort] || { createdAt: -1 })
      .lean();

    const complaintCounts = await Complaint.aggregate([
      { $match: { isRemoved: false } },
      { $group: { _id: '$citizen', count: { $sum: 1 } } },
    ]);
    const countMap = Object.fromEntries(
      complaintCounts.map((item) => [item._id?.toString(), item.count])
    );

    const enriched = users.map((u) => ({
      ...u,
      complaintsCount: countMap[u._id.toString()] || 0,
    }));

    res.json({ users: enriched, total: enriched.length });
  } catch (err) {
    next(err);
  }
};

exports.getUserDetails = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-passwordHash -resetToken -resetTokenExpires')
      .lean();
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const [complaints, activities, staffProfile] = await Promise.all([
      Complaint.find({ citizen: user._id })
        .select('complaintId title category status priority upvoteCount createdAt')
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
      ActivityLog.find({ actor: user._id }).sort({ createdAt: -1 }).limit(20).lean(),
      user.role === 'staff'
        ? Staff.findOne({ user: user._id }).populate('department', 'name code').lean()
        : null,
    ]);

    res.json({ user, staffProfile, complaints, activities });
  } catch (err) {
    next(err);
  }
};

exports.updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, phone, address, role, isActive, blockReason } = req.body;

    const user = await User.findById(id).select('-passwordHash');
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (req.user._id.toString() === id && role && role !== 'admin') {
      return res.status(400).json({ message: 'You cannot demote your own administrator role.' });
    }
    if (req.user._id.toString() === id && isActive === false) {
      return res.status(400).json({ message: 'You cannot block your own administrator account.' });
    }

    if (name !== undefined && String(name).trim().length >= 2) user.name = String(name).trim();
    if (phone !== undefined) user.phone = String(phone).trim();
    if (address !== undefined) user.address = String(address).trim();
    if (role && USER_ROLES.includes(role)) user.role = role;
    if (isActive !== undefined) {
      user.isActive = Boolean(isActive);
      user.blockReason = user.isActive ? '' : String(blockReason || 'Suspended by Administrator').trim();
    }

    await user.save();

    await logActivity({
      actor: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      actionType: 'USER_UPDATE',
      targetType: 'User',
      targetId: user.email,
      summary: `Updated user ${user.name} (${user.email}, role: ${user.role}, active: ${user.isActive})`,
      req,
    });

    res.json({ message: 'User updated successfully.', user });
  } catch (err) {
    next(err);
  }
};

exports.toggleUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason = '' } = req.body || {};
    if (req.user._id.toString() === id) {
      return res.status(400).json({ message: 'You cannot deactivate your own admin account.' });
    }
    const user = await User.findById(id).select('-passwordHash');
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }
    user.isActive = !user.isActive;
    user.blockReason = user.isActive ? '' : String(reason).trim() || 'Blocked by Administrator';
    await user.save();

    await logActivity({
      actor: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      actionType: user.isActive ? 'USER_UNBLOCK' : 'USER_BLOCK',
      targetType: 'User',
      targetId: user.email,
      summary: `${user.isActive ? 'Unblocked' : 'Blocked'} user ${user.name} (${user.email})`,
      req,
    });

    res.json({ message: `User ${user.isActive ? 'activated' : 'blocked'}.`, user });
  } catch (err) {
    next(err);
  }
};

exports.deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (req.user._id.toString() === id) {
      return res.status(400).json({ message: 'You cannot delete your own administrator account.' });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (user.role === 'admin') {
      const adminCount = await User.countDocuments({ role: 'admin', isActive: true });
      if (adminCount <= 1) {
        return res.status(400).json({ message: 'Cannot delete the last active administrator.' });
      }
    }

    await Promise.all([
      Staff.deleteMany({ user: user._id }),
      Notification.deleteMany({ recipient: user._id }),
      Upvote.deleteMany({ user: user._id }),
      Comment.deleteMany({ author: user._id }),
    ]);

    await User.deleteOne({ _id: user._id });

    await logActivity({
      actor: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      actionType: 'USER_DELETE',
      targetType: 'User',
      targetId: user.email,
      summary: `Deleted user account ${user.name} (${user.email})`,
      req,
    });

    res.json({ message: 'User account deleted successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.getActivityLogs = async (req, res, next) => {
  try {
    const { actionType, actorRole, search, limit = 50 } = req.query;
    const filter = {};
    if (actionType && actionType !== 'All') filter.actionType = actionType;
    if (actorRole && actorRole !== 'All') filter.actorRole = actorRole;
    if (search && search.trim()) {
      const q = search.trim();
      filter.$or = [
        { actorName: { $regex: q, $options: 'i' } },
        { summary: { $regex: q, $options: 'i' } },
        { targetId: { $regex: q, $options: 'i' } },
      ];
    }

    const parsedLimit = Math.min(100, Math.max(10, Number(limit) || 50));
    const activities = await ActivityLog.find(filter)
      .sort({ createdAt: -1 })
      .limit(parsedLimit)
      .lean();

    res.json({ activities });
  } catch (err) {
    next(err);
  }
};

exports.getContactMessages = async (req, res, next) => {
  try {
    const { status, type, search } = req.query;
    const filter = {};
    if (status && status !== 'All') filter.status = status;
    if (type && type !== 'All') filter.type = type;
    if (search && search.trim()) {
      const q = search.trim();
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
        { subject: { $regex: q, $options: 'i' } },
        { message: { $regex: q, $options: 'i' } },
      ];
    }

    const messages = await ContactMessage.find(filter)
      .populate('respondedBy', 'name email')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ messages });
  } catch (err) {
    next(err);
  }
};

exports.updateContactMessage = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, adminNotes } = req.body;
    const msg = await ContactMessage.findById(id);
    if (!msg) {
      return res.status(404).json({ message: 'Feedback/Inquiry record not found.' });
    }

    if (status && ['New', 'In Review', 'Resolved'].includes(status)) {
      msg.status = status;
    }
    if (adminNotes !== undefined) {
      msg.adminNotes = String(adminNotes).trim();
    }
    msg.respondedBy = req.user._id;
    msg.respondedAt = new Date();
    await msg.save();

    await logActivity({
      actor: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      actionType: 'FEEDBACK_UPDATE',
      targetType: 'Feedback',
      targetId: msg._id,
      summary: `Updated inquiry "${msg.subject}" to ${msg.status}`,
      req,
    });

    res.json({ message: 'Feedback record updated.', contactMessage: msg });
  } catch (err) {
    next(err);
  }
};

exports.deleteContactMessage = async (req, res, next) => {
  try {
    const deleted = await ContactMessage.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Inquiry not found.' });
    }
    res.json({ message: 'Inquiry deleted.' });
  } catch (err) {
    next(err);
  }
};

exports.exportDataCsv = async (req, res, next) => {
  try {
    const { resource } = req.params;
    let csv = '';
    let filename = `civiclens-${resource}-${new Date().toISOString().slice(0, 10)}.csv`;

    if (resource === 'complaints') {
      const rows = await Complaint.find({ isRemoved: false })
        .populate('citizen', 'name email')
        .populate('assignedDepartment', 'name code')
        .sort({ createdAt: -1 })
        .lean();
      const header = ['Complaint ID', 'Title', 'Category', 'Status', 'Priority', 'Upvotes', 'Address', 'Ward', 'Department', 'Reporter', 'Created At'];
      const lines = rows.map((r) => [
        r.complaintId,
        r.title,
        r.category,
        r.status,
        r.priority,
        r.upvoteCount,
        r.location?.address || '',
        r.location?.ward || '',
        r.assignedDepartment?.name || 'Unassigned',
        r.citizen?.name || '',
        new Date(r.createdAt).toISOString(),
      ]);
      csv = [header, ...lines].map((row) => row.map(csvEscape).join(',')).join('\n');
    } else if (resource === 'users') {
      const rows = await User.find()
        .select('-passwordHash -resetToken -resetTokenExpires')
        .sort({ createdAt: -1 })
        .lean();
      const header = ['Name', 'Email', 'Role', 'Status', 'Phone', 'Address', 'Last Login', 'Created At'];
      const lines = rows.map((u) => [
        u.name,
        u.email,
        u.role,
        u.isActive ? 'Active' : 'Blocked',
        u.phone || '',
        u.address || '',
        u.lastLoginAt ? new Date(u.lastLoginAt).toISOString() : 'Never',
        new Date(u.createdAt).toISOString(),
      ]);
      csv = [header, ...lines].map((row) => row.map(csvEscape).join(',')).join('\n');
    } else if (resource === 'activities') {
      const rows = await ActivityLog.find().sort({ createdAt: -1 }).limit(500).lean();
      const header = ['Timestamp', 'Actor', 'Role', 'Action Type', 'Target Type', 'Target ID', 'Summary'];
      const lines = rows.map((a) => [
        new Date(a.createdAt).toISOString(),
        a.actorName,
        a.actorRole,
        a.actionType,
        a.targetType,
        a.targetId || '',
        a.summary,
      ]);
      csv = [header, ...lines].map((row) => row.map(csvEscape).join(',')).join('\n');
    } else if (resource === 'feedback') {
      const rows = await ContactMessage.find().sort({ createdAt: -1 }).lean();
      const header = ['Date', 'Name', 'Email', 'Type', 'Rating', 'Subject', 'Status', 'Message', 'Admin Notes'];
      const lines = rows.map((m) => [
        new Date(m.createdAt).toISOString(),
        m.name,
        m.email,
        m.type,
        m.rating || '',
        m.subject,
        m.status,
        m.message,
        m.adminNotes || '',
      ]);
      csv = [header, ...lines].map((row) => row.map(csvEscape).join(',')).join('\n');
    } else {
      return res.status(400).json({ message: 'Unsupported export resource.' });
    }

    await logActivity({
      actor: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      actionType: 'DATA_EXPORT',
      targetType: 'System',
      targetId: resource,
      summary: `Exported ${resource} dataset as CSV`,
      req,
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  } catch (err) {
    next(err);
  }
};
