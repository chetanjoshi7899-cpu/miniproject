const mongoose = require('mongoose');
const { USER_ROLES } = require('../config/constants');

const activityLogSchema = new mongoose.Schema(
  {
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    actorName: {
      type: String,
      required: true,
      trim: true,
    },
    actorRole: {
      type: String,
      enum: USER_ROLES,
      required: true,
    },
    actionType: {
      type: String,
      required: true,
      enum: [
        'LOGIN',
        'ADMIN_LOGIN',
        'REGISTER',
        'PROFILE_UPDATE',
        'PASSWORD_CHANGE',
        'COMPLAINT_SUBMIT',
        'COMPLAINT_UPVOTE',
        'COMPLAINT_COMMENT',
        'COMPLAINT_STATUS_UPDATE',
        'COMPLAINT_ASSIGN',
        'COMPLAINT_REMOVE',
        'USER_UPDATE',
        'USER_BLOCK',
        'USER_UNBLOCK',
        'USER_DELETE',
        'DEPARTMENT_MANAGE',
        'STAFF_MANAGE',
        'FEEDBACK_UPDATE',
        'DATA_EXPORT',
      ],
    },
    targetType: {
      type: String,
      enum: ['User', 'Complaint', 'Department', 'Staff', 'Feedback', 'System'],
      default: 'System',
    },
    targetId: {
      type: String,
      default: '',
    },
    summary: {
      type: String,
      required: true,
      trim: true,
    },
    ipAddress: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

activityLogSchema.index({ actor: 1, createdAt: -1 });
activityLogSchema.index({ actionType: 1, createdAt: -1 });
activityLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('ActivityLog', activityLogSchema);
