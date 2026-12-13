const mongoose = require('mongoose');
const { CATEGORIES, COMPLAINT_STATUSES, PRIORITIES } = require('../config/constants');

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    filename: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const complaintSchema = new mongoose.Schema(
  {
    complaintId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Complaint title is required'],
      trim: true,
      minlength: [5, 'Title must be at least 5 characters'],
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      required: [true, 'Detailed description is required'],
      trim: true,
      minlength: [15, 'Description must be at least 15 characters'],
      maxlength: [2500, 'Description cannot exceed 2500 characters'],
    },
    category: {
      type: String,
      required: [true, 'Complaint category is required'],
      enum: CATEGORIES,
    },
    location: {
      address: {
        type: String,
        required: [true, 'Location address is required'],
        trim: true,
      },
      ward: {
        type: String,
        trim: true,
        default: '',
      },
      coordinates: {
        lat: {
          type: Number,
          required: [true, 'Latitude is required'],
          min: -90,
          max: 90,
        },
        lng: {
          type: Number,
          required: [true, 'Longitude is required'],
          min: -180,
          max: 180,
        },
      },
    },
    beforeImages: {
      type: [imageSchema],
      default: [],
    },
    afterImages: {
      type: [imageSchema],
      default: [],
    },
    status: {
      type: String,
      enum: COMPLAINT_STATUSES,
      default: 'Submitted',
    },
    priority: {
      type: String,
      enum: PRIORITIES,
      default: 'Medium',
    },
    priorityReason: {
      type: String,
      default: 'Assigned by category rule',
    },
    priorityOverridden: {
      type: Boolean,
      default: false,
    },
    // Complaint Escalation
escalation: {
  level: {
    type: Number,
    default: 0,
  },
  isEscalated: {
    type: Boolean,
    default: false,
  },
  lastEscalatedAt: {
    type: Date,
    default: null,
  },
  reason: {
    type: String,
    default: '',
  },
},
        // AI Complaint Verification
    aiVerification: {
      status: {
        type: String,
        enum: ['Pending', 'Analyzed', 'Needs Review', 'Failed'],
        default: 'Pending',
      },
      riskScore: {
        type: Number,
        min: 0,
        max: 100,
        default: null,
      },
      flags: {
        type: [String],
        default: [],
      },
      analysis: {
        type: String,
        default: '',
      },
      analyzedAt: {
        type: Date,
        default: null,
      },
      reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
      },
      reviewedAt: {
        type: Date,
        default: null,
      },
      adminDecision: {
        type: String,
        enum: ['Verified', 'Rejected', 'Needs More Evidence', null],
        default: null,
      },
    },
    citizen: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedDepartment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
    },
    suggestedDepartment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
    },
    assignedStaff: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Staff',
      default: null,
    },
    officialRemarks: {
      type: String,
      trim: true,
      default: '',
    },
    upvoteCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isRemoved: {
      type: Boolean,
      default: false,
    },
    removalReason: {
      type: String,
      trim: true,
      default: '',
    },
    removedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    removedAt: {
      type: Date,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

complaintSchema.index({ category: 1, status: 1, isRemoved: 1 });
complaintSchema.index({ citizen: 1, createdAt: -1 });
complaintSchema.index({ assignedDepartment: 1, status: 1 });
complaintSchema.index({ assignedStaff: 1, status: 1 });
complaintSchema.index({ priority: 1, upvoteCount: -1, createdAt: -1 });

module.exports = mongoose.model('Complaint', complaintSchema);
