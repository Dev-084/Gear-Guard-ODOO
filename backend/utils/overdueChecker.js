const MaintenanceRequest = require('../models/MaintenanceRequest');
const { notifyOverdue } = require('./notificationHelper');

// Check for overdue requests and send notifications
const checkOverdueRequests = async () => {
  try {
    const now = new Date();
    const overdueRequests = await MaintenanceRequest.find({
      scheduledDate: { $lt: now },
      stage: { $nin: ['repaired', 'scrap'] },
    })
      .populate('assignedTo', '_id')
      .populate('requestedBy', '_id');

    for (const request of overdueRequests) {
      // Check if notification already sent today (to avoid spam)
      // For now, we'll send notification - in production, you might want to track last notification date
      await notifyOverdue(
        request._id,
        request.assignedTo?._id,
        request.requestedBy?._id
      );
    }

    console.log(`Checked ${overdueRequests.length} overdue requests`);
  } catch (error) {
    console.error('Error checking overdue requests:', error);
  }
};

module.exports = {
  checkOverdueRequests,
};

