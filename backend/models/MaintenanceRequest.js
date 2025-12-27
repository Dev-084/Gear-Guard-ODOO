const mongoose = require('mongoose');

const maintenanceRequestSchema = new mongoose.Schema(
  {
    subject: {
      type: String,
      required: [true, 'Subject is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    equipment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Equipment',
      required: [true, 'Equipment is required'],
    },
    equipmentCategory: {
      type: String,
      trim: true,
    },
    maintenanceTeam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MaintenanceTeam',
      required: [true, 'Maintenance team is required'],
    },
    requestType: {
      type: String,
      enum: ['corrective', 'preventive'],
      required: [true, 'Request type is required'],
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
    },
    stage: {
      type: String,
      enum: ['new', 'in_progress', 'repaired', 'scrap'],
      default: 'new',
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Requested by is required'],
    },
    scheduledDate: {
      type: Date,
      default: null,
    },
    completedDate: {
      type: Date,
      default: null,
    },
    durationHours: {
      type: Number,
      default: null,
    },
    workStartTime: {
      type: Date,
      default: null,
    },
    workEndTime: {
      type: Date,
      default: null,
    },
    acceptedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    acceptedAt: {
      type: Date,
      default: null,
    },
    ticketSent: {
      type: Boolean,
      default: false,
    },
    ticketSentAt: {
      type: Date,
      default: null,
    },
    ticketSentBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Virtual for isOverdue
maintenanceRequestSchema.virtual('isOverdue').get(function () {
  if (!this.scheduledDate || this.stage === 'repaired' || this.stage === 'scrap') {
    return false;
  }
  return new Date() > this.scheduledDate;
});

// Index for faster queries
maintenanceRequestSchema.index({ equipment: 1 });
maintenanceRequestSchema.index({ maintenanceTeam: 1 });
maintenanceRequestSchema.index({ stage: 1 });
maintenanceRequestSchema.index({ assignedTo: 1 });
maintenanceRequestSchema.index({ requestedBy: 1 });

// Ensure virtual fields are serialized
maintenanceRequestSchema.set('toJSON', { virtuals: true });
maintenanceRequestSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('MaintenanceRequest', maintenanceRequestSchema);

