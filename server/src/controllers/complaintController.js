const mongoose = require('mongoose');
const Complaint = require('../models/Complaint');
const Department = require('../models/Department');
const ComplaintHistory = require('../models/ComplaintHistory');
const Comment = require('../models/Comment');
const Upvote = require('../models/Upvote');
const Notification = require('../models/Notification');
const { CATEGORIES, COMPLAINT_STATUSES } = require('../config/constants');
const { logActivity } = require('../utils/activityLogger');
const {
  calculateHaversineKm,
  suggestDepartmentCode,
  evaluateAutoPriority,
  findPotentialDuplicates,
  generateComplaintId,
} = require('../utils/rulesEngine');

exports.checkDuplicates = async (req, res, next) => {
  try {
    const { category, lat, lng } = req.query;
    const parsedLat = Number(lat);
    const parsedLng = Number(lng);

    if (!category || !CATEGORIES.includes(category)) {
      return res.status(400).json({ message: 'Valid category is required.' });
    }
    if (Number.isNaN(parsedLat) || Number.isNaN(parsedLng)) {
      return res.status(400).json({ message: 'Valid numeric coordinates (lat, lng) are required.' });
    }

    const duplicates = await findPotentialDuplicates({
      ComplaintModel: Complaint,
      category,
      lat: parsedLat,
      lng: parsedLng,
    });

    const deptCode = suggestDepartmentCode(category);
    const suggestedDepartment = await Department.findOne({ code: deptCode }).select('name code');

    res.json({
      duplicates,
      suggestedDepartment,
      radiusKm: Number(process.env.DUPLICATE_RADIUS_KM || 0.5),
      windowDays: Number(process.env.DUPLICATE_WINDOW_DAYS || 30),
    });
  } catch (err) {
    next(err);
  }
};

exports.createComplaint = async (req, res, next) => {
  try {
    const { title, description, category, address, ward = '', lat, lng } = req.body;
    const parsedLat = Number(lat);
    const parsedLng = Number(lng);

    if (!title || !description || !category || !address) {
      return res.status(400).json({
        message: 'Title, description, category, and location address are required.',
      });
    }
    if (!CATEGORIES.includes(category)) {
      return res.status(400).json({ message: 'Invalid complaint category selected.' });
    }
    if (
      Number.isNaN(parsedLat) ||
      Number.isNaN(parsedLng) ||
      parsedLat < -90 ||
      parsedLat > 90 ||
      parsedLng < -180 ||
      parsedLng > 180
    ) {
      return res.status(400).json({ message: 'Valid map coordinates (latitude and longitude) are required.' });
    }

    const beforeImages = (req.files || []).map((file) => ({
      url: `/uploads/${file.filename}`,
      filename: file.filename,
    }));

    const deptCode = suggestDepartmentCode(category);
    const suggestedDept = await Department.findOne({ code: deptCode }).select('_id name code');
    const priorityEval = evaluateAutoPriority({ category, title, description, upvoteCount: 0 });
    const complaintId = await generateComplaintId(Complaint);

    const complaint = await Complaint.create({
      complaintId,
      title: title.trim(),
      description: description.trim(),
      category,
      location: {
        address: address.trim(),
        ward: ward.trim(),
        coordinates: { lat: parsedLat, lng: parsedLng },
      },
      beforeImages,
      status: 'Submitted',
      priority: priorityEval.priority,
      priorityReason: priorityEval.reason,
      citizen: req.user._id,
      suggestedDepartment: suggestedDept ? suggestedDept._id : null,
    });

    await ComplaintHistory.create({
      complaint: complaint._id,
      previousStatus: null,
      newStatus: 'Submitted',
      updatedBy: req.user._id,
      updatedByName: req.user.name,
      updatedByRole: req.user.role,
      remarks: 'Complaint submitted by citizen.',
    });

    await logActivity({
      actor: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      actionType: 'COMPLAINT_SUBMIT',
      targetType: 'Complaint',
      targetId: complaint.complaintId,
      summary: `Submitted ${complaint.complaintId}: ${complaint.title}`,
      req,
    });

    const populated = await Complaint.findById(complaint._id)
      .populate('citizen', 'name email')
      .populate('suggestedDepartment', 'name code')
      .populate('assignedDepartment', 'name code');

    res.status(201).json({
      message: 'Complaint submitted successfully.',
      complaint: populated,
    });
  } catch (err) {
    next(err);
  }
};

exports.getComplaints = async (req, res, next) => {
  try {
    const {
      category,
      status,
      priority,
      search,
      ward,
      department,
      mine,
      lat,
      lng,
      radiusKm,
      dateFrom,
      dateTo,
      sort = 'newest',
      includeRemoved,
    } = req.query;

    const filter = {};
    if (!(includeRemoved === 'true' && req.user && req.user.role === 'admin')) {
      filter.isRemoved = false;
    }

    if (category && category !== 'All') filter.category = category;
    if (status && status !== 'All') {
      if (status === 'PendingGroup') {
        filter.status = { $in: ['Submitted', 'Under Review', 'Assigned'] };
      } else if (status === 'ResolvedGroup') {
        filter.status = { $in: ['Resolved', 'Closed'] };
      } else {
        filter.status = status;
      }
    }
    if (priority && priority !== 'All') filter.priority = priority;
    if (ward) filter['location.ward'] = { $regex: ward.trim(), $options: 'i' };
    if (department && mongoose.Types.ObjectId.isValid(department)) {
      filter.assignedDepartment = department;
    }
    if (mine === 'true' && req.user) {
      filter.citizen = req.user._id;
    }
    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
      if (dateTo) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    if (search && search.trim()) {
      const q = search.trim();
      filter.$or = [
        { complaintId: { $regex: q, $options: 'i' } },
        { title: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
        { 'location.address': { $regex: q, $options: 'i' } },
        { 'location.ward': { $regex: q, $options: 'i' } },
      ];
    }

    const sortObj =
      sort === 'upvotes'
        ? { upvoteCount: -1, createdAt: -1 }
        : sort === 'oldest'
        ? { createdAt: 1 }
        : { createdAt: -1 };

    let complaints = await Complaint.find(filter)
      .populate('citizen', 'name')
      .populate('suggestedDepartment', 'name code')
      .populate('assignedDepartment', 'name code')
      .populate({
        path: 'assignedStaff',
        select: 'employeeId designation user',
        populate: { path: 'user', select: 'name' },
      })
      .sort(sortObj)
      .lean();

    // Optional deterministic proximity filtering
    const hasCoords = lat !== undefined && lng !== undefined && !Number.isNaN(Number(lat)) && !Number.isNaN(Number(lng));
    if (hasCoords) {
      const uLat = Number(lat);
      const uLng = Number(lng);
      const maxRadius = Number(radiusKm || 5);
      complaints = complaints
        .map((c) => ({
          ...c,
          distanceKm: calculateHaversineKm(
            uLat,
            uLng,
            c.location.coordinates.lat,
            c.location.coordinates.lng
          ),
        }))
        .filter((c) => (radiusKm ? c.distanceKm <= maxRadius : true));

      if (sort === 'nearest') {
        complaints.sort((a, b) => a.distanceKm - b.distanceKm);
      }
    }

    if (sort === 'priority') {
      const priorityRank = { Critical: 4, High: 3, Medium: 2, Low: 1 };
      complaints.sort((a, b) => (priorityRank[b.priority] || 0) - (priorityRank[a.priority] || 0));
    }

    // Attach hasUpvoted flag for authenticated user
    let upvotedSet = new Set();
    if (req.user && complaints.length > 0) {
      const ids = complaints.map((c) => c._id);
      const userUpvotes = await Upvote.find({
        user: req.user._id,
        complaint: { $in: ids },
      }).select('complaint');
      upvotedSet = new Set(userUpvotes.map((u) => u.complaint.toString()));
    }

    const enriched = complaints.map((c) => ({
      ...c,
      hasUpvoted: upvotedSet.has(c._id.toString()),
    }));

    res.json({ complaints: enriched, total: enriched.length });
  } catch (err) {
    next(err);
  }
};

exports.getComplaintById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id)
      ? { _id: id }
      : { complaintId: id.toUpperCase().trim() };

    const complaint = await Complaint.findOne(query)
      .populate('citizen', 'name email phone')
      .populate('suggestedDepartment', 'name code')
      .populate('assignedDepartment', 'name code contactEmail contactPhone')
      .populate({
        path: 'assignedStaff',
        select: 'employeeId designation phone user',
        populate: { path: 'user', select: 'name email' },
      })
      .lean();

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found. Verify the Complaint ID and try again.' });
    }

    if (complaint.isRemoved && (!req.user || req.user.role !== 'admin')) {
      return res.status(404).json({
        message: 'This complaint has been removed by administration.',
        removed: true,
        removalReason: complaint.removalReason,
      });
    }

    const [history, comments, userUpvote] = await Promise.all([
      ComplaintHistory.find({ complaint: complaint._id }).sort({ createdAt: 1 }).lean(),
      Comment.find({ complaint: complaint._id }).sort({ createdAt: 1 }).lean(),
      req.user ? Upvote.findOne({ complaint: complaint._id, user: req.user._id }) : null,
    ]);

    // Deterministic nearby complaints within 2 km
    const nearbyCandidates = await Complaint.find({
      _id: { $ne: complaint._id },
      isRemoved: false,
    })
      .select('complaintId title category status location upvoteCount createdAt')
      .limit(50)
      .lean();

    const nearby = nearbyCandidates
      .map((item) => ({
        ...item,
        distanceKm: calculateHaversineKm(
          complaint.location.coordinates.lat,
          complaint.location.coordinates.lng,
          item.location.coordinates.lat,
          item.location.coordinates.lng
        ),
      }))
      .filter((item) => item.distanceKm <= 2)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 4);

    // Protect citizen email/phone from public anonymous view
    if (!req.user || (req.user.role === 'citizen' && req.user._id.toString() !== complaint.citizen?._id?.toString())) {
      if (complaint.citizen) {
        complaint.citizen = { _id: complaint.citizen._id, name: complaint.citizen.name };
      }
    }

    res.json({
      complaint: {
        ...complaint,
        hasUpvoted: Boolean(userUpvote),
      },
      history,
      comments,
      nearby,
    });
  } catch (err) {
    next(err);
  }
};

exports.toggleUpvote = async (req, res, next) => {
  try {
    const { id } = req.params;
    const complaint = await Complaint.findById(id);
    if (!complaint || complaint.isRemoved) {
      return res.status(404).json({ message: 'Complaint not found.' });
    }

    const existing = await Upvote.findOne({ complaint: complaint._id, user: req.user._id });
    let hasUpvoted;

    if (existing) {
      await Upvote.deleteOne({ _id: existing._id });
      complaint.upvoteCount = Math.max(0, complaint.upvoteCount - 1);
      hasUpvoted = false;
    } else {
      await Upvote.create({ complaint: complaint._id, user: req.user._id });
      complaint.upvoteCount += 1;
      hasUpvoted = true;
    }

    // Re-evaluate deterministic priority if not manually overridden by Admin
    if (!complaint.priorityOverridden) {
      const evalResult = evaluateAutoPriority({
        category: complaint.category,
        title: complaint.title,
        description: complaint.description,
        upvoteCount: complaint.upvoteCount,
      });
      complaint.priority = evalResult.priority;
      complaint.priorityReason = evalResult.reason;
    }

    await complaint.save();

    if (hasUpvoted) {
      await logActivity({
        actor: req.user._id,
        actorName: req.user.name,
        actorRole: req.user.role,
        actionType: 'COMPLAINT_UPVOTE',
        targetType: 'Complaint',
        targetId: complaint.complaintId,
        summary: `Upvoted complaint ${complaint.complaintId}`,
        req,
      });
    }

    res.json({
      complaintId: complaint._id,
      upvoteCount: complaint.upvoteCount,
      hasUpvoted,
      priority: complaint.priority,
    });
  } catch (err) {
    next(err);
  }
};

exports.addComment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { message } = req.body;
    if (!message || message.trim().length < 2) {
      return res.status(400).json({ message: 'Comment message must be at least 2 characters.' });
    }

    const complaint = await Complaint.findById(id);
    if (!complaint || complaint.isRemoved) {
      return res.status(404).json({ message: 'Complaint not found.' });
    }

    const isOfficial = req.user.role === 'admin' || req.user.role === 'staff';
    const comment = await Comment.create({
      complaint: complaint._id,
      author: req.user._id,
      authorName: req.user.name,
      authorRole: req.user.role,
      message: message.trim(),
      isOfficial,
    });

    if (complaint.citizen.toString() !== req.user._id.toString()) {
      await Notification.create({
        recipient: complaint.citizen,
        complaint: complaint._id,
        complaintCode: complaint.complaintId,
        title: `New ${isOfficial ? 'Official ' : ''}Update on ${complaint.complaintId}`,
        message: `${req.user.name} commented: "${message.trim().slice(0, 90)}"`,
        type: 'comment',
      });
    }

    await logActivity({
      actor: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      actionType: 'COMPLAINT_COMMENT',
      targetType: 'Complaint',
      targetId: complaint.complaintId,
      summary: `Commented on ${complaint.complaintId}`,
      req,
    });

    res.status(201).json({ comment });
  } catch (err) {
    next(err);
  }
};

exports.getPublicStats = async (_req, res, next) => {
  try {
    const activeFilter = { isRemoved: false };
    const [total, pending, inProgress, resolved, byCategory, recentResolved] = await Promise.all([
      Complaint.countDocuments(activeFilter),
      Complaint.countDocuments({
        ...activeFilter,
        status: { $in: ['Submitted', 'Under Review', 'Assigned'] },
      }),
      Complaint.countDocuments({ ...activeFilter, status: 'In Progress' }),
      Complaint.countDocuments({
        ...activeFilter,
        status: { $in: ['Resolved', 'Closed'] },
      }),
      Complaint.aggregate([
        { $match: activeFilter },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Complaint.find({ ...activeFilter, status: { $in: ['Resolved', 'Closed'] } })
        .select('complaintId title category location status resolvedAt updatedAt')
        .sort({ updatedAt: -1 })
        .limit(4)
        .lean(),
    ]);

    res.json({
      stats: {
        total,
        pending,
        inProgress,
        resolved,
        activeIssues: pending + inProgress,
      },
      byCategory,
      recentResolved,
      categories: CATEGORIES,
      statuses: COMPLAINT_STATUSES,
    });
  } catch (err) {
    next(err);
  }
};
