const Notification = require('../models/Notification');
const MaintenanceRequest = require('../models/MaintenanceRequest');

// Create notification for user
const createNotification = async (userId, type, title, message, relatedRequestId = null) => {
  try {
    const notification = await Notification.create({
      user: userId,
      type,
      title,
      message,
      relatedRequest: relatedRequestId,
    });
    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
    return null;
  }
};

// Notify when request is assigned
const notifyAssignment = async (requestId, assignedToId) => {
  if (!assignedToId) return;

  const request = await MaintenanceRequest.findById(requestId)
    .populate('equipment', 'equipmentName');

  if (!request) return;

  await createNotification(
    assignedToId,
    'assignment',
    'New Request Assignment',
    `You have been assigned to maintenance request: "${request.subject}" for ${request.equipment?.equipmentName || 'equipment'}`,
    requestId
  );
};

// Notify about overdue requests
const notifyOverdue = async (requestId, assignedToId, requestedById) => {
  const request = await MaintenanceRequest.findById(requestId)
    .populate('equipment', 'equipmentName');

  if (!request) return;

  const message = `Maintenance request "${request.subject}" for ${request.equipment?.equipmentName || 'equipment'} is now overdue. Scheduled date: ${new Date(request.scheduledDate).toLocaleDateString()}`;

  // Notify assigned technician
  if (assignedToId) {
    await createNotification(
      assignedToId,
      'overdue',
      'Overdue Request',
      message,
      requestId
    );
  }

  // Notify requester
  if (requestedById && requestedById.toString() !== assignedToId?.toString()) {
    await createNotification(
      requestedById,
      'overdue',
      'Overdue Request',
      message,
      requestId
    );
  }
};

// Notify when request is completed
const notifyCompletion = async (requestId, assignedToId, requestedById) => {
  const request = await MaintenanceRequest.findById(requestId)
    .populate('equipment', 'equipmentName');

  if (!request) return;

  const message = `Maintenance request "${request.subject}" for ${request.equipment?.equipmentName || 'equipment'} has been completed.`;

  // Notify requester
  if (requestedById) {
    await createNotification(
      requestedById,
      'completion',
      'Request Completed',
      message,
      requestId
    );
  }

  // Notify assigned technician
  if (assignedToId && assignedToId.toString() !== requestedById?.toString()) {
    await createNotification(
      assignedToId,
      'completion',
      'Request Completed',
      message,
      requestId
    );
  }
};

module.exports = {
  createNotification,
  notifyAssignment,
  notifyOverdue,
  notifyCompletion,
};

