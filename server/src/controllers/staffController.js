const Complaint = require('../models/Complaint');
const Staff = require('../models/Staff');
const ComplaintHistory = require('../models/ComplaintHistory');
const Notification = require('../models/Notification');
const { logActivity } = require('../utils/activityLogger');

const ALLOWED_STAFF_STATUSES = ['Assigned', 'In Progress', 'Resolved'];

exports.getAssignedComplaints = async (req, res, next) => {
  try {
    const staffProfile = await Staff.findOne({ user: req.user._id }).populate('department', 'name code');
    if (!staffProfile) {
      return res.status(404).json({ message: 'Staff profile not found for this account.' });
    }

    const { status } = req.query;
    const filter = {
      isRemoved: false,
      assignedStaff: staffProfile._id,
    };

    if (status && status !== 'All') {
      if (status === 'Pending') {
        filter.status = { $in: ['Assigned', 'In Progress'] };
      } else if (status === 'Completed') {
        filter.status = { $in: ['Resolved', 'Closed'] };
      } else {
        filter.status = status;
      }
    }

    const complaints = await Complaint.find(filter)
      .populate('citizen', 'name phone')
      .populate('assignedDepartment', 'name code')
      .sort({ createdAt: -1 })
      .lean();

    const allCountFilter = { isRemoved: false, assignedStaff: staffProfile._id };
    const [totalAssigned, pendingCount, inProgressCount, completedCount] = await Promise.all([
      Complaint.countDocuments(allCountFilter),
      Complaint.countDocuments({ ...allCountFilter, status: 'Assigned' }),
      Complaint.countDocuments({ ...allCountFilter, status: 'In Progress' }),
      Complaint.countDocuments({ ...allCountFilter, status: { $in: ['Resolved', 'Closed'] } }),
    ]);

    res.json({
      staffProfile,
      stats: {
        totalAssigned,
        pending: pendingCount + inProgressCount,
        inProgress: inProgressCount,
        completed: completedCount,
      },
      complaints,
    });
  } catch (err) {
    next(err);
  }
};

exports.updateTaskProgress = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, remarks = '' } = req.body;

    const staffProfile = await Staff.findOne({ user: req.user._id });
    if (!staffProfile) {
      return res.status(404).json({ message: 'Staff profile not found.' });
    }

    const complaint = await Complaint.findOne({
      _id: id,
      assignedStaff: staffProfile._id,
      isRemoved: false,
    });

    if (!complaint) {
      return res.status(404).json({ message: 'Assigned complaint task not found.' });
    }

    if (status && !ALLOWED_STAFF_STATUSES.includes(status)) {
      return res.status(400).json({
        message: 'Staff may update task status to Assigned, In Progress, or Resolved.',
      });
    }

    const previousStatus = complaint.status;
    const nextStatus = status || complaint.status;

    const newAfterImages = (req.files || []).map((file) => ({
      url: `/uploads/${file.filename}`,
      filename: file.filename,
    }));

    if (newAfterImages.length > 0) {
      complaint.afterImages.push(...newAfterImages);
    }

    if (remarks.trim()) {
      complaint.officialRemarks = remarks.trim();
    }

    complaint.status = nextStatus;
    if (nextStatus === 'Resolved' && !complaint.resolvedAt) {
      complaint.resolvedAt = new Date();
    }

    await complaint.save();

    await ComplaintHistory.create({
      complaint: complaint._id,
      previousStatus,
      newStatus: nextStatus,
      updatedBy: req.user._id,
      updatedByName: req.user.name,
      updatedByRole: req.user.role,
      remarks:
        remarks.trim() ||
        (newAfterImages.length > 0
          ? `Uploaded ${newAfterImages.length} completion photo(s) and updated status to ${nextStatus}.`
          : `Work progress updated to ${nextStatus}.`),
    });

    await Notification.create({
      recipient: complaint.citizen,
      complaint: complaint._id,
      complaintCode: complaint.complaintId,
      title: `Work Update on ${complaint.complaintId}: ${nextStatus}`,
      message: remarks.trim()
        ? `${req.user.name} (${nextStatus}): ${remarks.trim()}`
        : `Department staff updated your complaint to ${nextStatus}.`,
      type: nextStatus === 'Resolved' ? 'resolution' : 'status_change',
    });

    await logActivity({
      actor: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      actionType: 'COMPLAINT_STATUS_UPDATE',
      targetType: 'Complaint',
      targetId: complaint.complaintId,
      summary: `Staff updated ${complaint.complaintId} (${previousStatus} → ${nextStatus})`,
      req,
    });

    const updated = await Complaint.findById(complaint._id)
      .populate('citizen', 'name phone')
      .populate('assignedDepartment', 'name code');

    res.json({ message: 'Task progress updated successfully.', complaint: updated });
  } catch (err) {
    next(err);
  }
};
