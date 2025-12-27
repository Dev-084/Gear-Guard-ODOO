const Equipment = require('../models/Equipment');
const MaintenanceRequest = require('../models/MaintenanceRequest');
const MaintenanceTeam = require('../models/MaintenanceTeam');
const User = require('../models/User');

// @desc    Get dashboard statistics
// @route   GET /api/statistics/dashboard
// @access  Private
const getDashboardStats = async (req, res) => {
  try {
    // Total equipment count
    const totalEquipment = await Equipment.countDocuments();

    // Requests by stage
    const requestsByStage = await MaintenanceRequest.aggregate([
      {
        $group: {
          _id: '$stage',
          count: { $sum: 1 },
        },
      },
    ]);

    // Format requests by stage
    const stageData = {
      new: 0,
      in_progress: 0,
      repaired: 0,
      scrap: 0,
    };

    requestsByStage.forEach((item) => {
      if (stageData.hasOwnProperty(item._id)) {
        stageData[item._id] = item.count;
      }
    });

    // Overdue requests
    const now = new Date();
    const overdueRequests = await MaintenanceRequest.find({
      scheduledDate: { $lt: now },
      stage: { $nin: ['repaired', 'scrap'] },
    })
      .populate('equipment', 'equipmentName')
      .populate('requestedBy', 'fullName')
      .sort({ scheduledDate: 1 })
      .limit(10);

    // Recent activity (last 10 requests)
    const recentActivity = await MaintenanceRequest.find()
      .populate('equipment', 'equipmentName')
      .populate('requestedBy', 'fullName')
      .populate('assignedTo', 'fullName')
      .sort({ updatedAt: -1 })
      .limit(10)
      .select('subject equipment requestedBy assignedTo stage updatedAt createdAt');

    res.json({
      totalEquipment,
      requestsByStage: stageData,
      overdueCount: overdueRequests.length,
      overdueRequests: overdueRequests.map((req) => ({
        _id: req._id,
        subject: req.subject,
        equipment: req.equipment?.equipmentName || 'N/A',
        requestedBy: req.requestedBy?.fullName || 'N/A',
        scheduledDate: req.scheduledDate,
        stage: req.stage,
      })),
      recentActivity: recentActivity.map((req) => ({
        _id: req._id,
        subject: req.subject,
        equipment: req.equipment?.equipmentName || 'N/A',
        requestedBy: req.requestedBy?.fullName || 'N/A',
        assignedTo: req.assignedTo?.fullName || 'Unassigned',
        stage: req.stage,
        updatedAt: req.updatedAt,
        createdAt: req.createdAt,
      })),
    });
  } catch (error) {
    res.status(500).json({
      message: error.message || 'Server error',
    });
  }
};

// @desc    Get reports statistics
// @route   GET /api/statistics/reports
// @access  Private
const getReportsStats = async (req, res) => {
  try {
    // Requests per team
    const requestsPerTeam = await MaintenanceRequest.aggregate([
      {
        $group: {
          _id: '$maintenanceTeam',
          count: { $sum: 1 },
        },
      },
    ]);

    const teamIds = requestsPerTeam.map((item) => item._id).filter(Boolean);
    const teams = await MaintenanceTeam.find({ _id: { $in: teamIds } });

    const teamMap = {};
    teams.forEach((team) => {
      teamMap[team._id.toString()] = team.teamName;
    });

    const requestsByTeam = requestsPerTeam
      .map((item) => ({
        team: teamMap[item._id?.toString()] || 'Unassigned',
        count: item.count,
      }))
      .sort((a, b) => b.count - a.count);

    // Requests per equipment category
    const requestsPerCategory = await MaintenanceRequest.aggregate([
      {
        $group: {
          _id: '$equipmentCategory',
          count: { $sum: 1 },
        },
      },
      {
        $sort: { count: -1 },
      },
    ]);

    const requestsByCategory = requestsPerCategory.map((item) => ({
      category: item._id || 'Uncategorized',
      count: item.count,
    }));

    // Average resolution time
    const completedRequests = await MaintenanceRequest.find({
      stage: 'repaired',
      completedDate: { $exists: true },
      createdAt: { $exists: true },
    }).select('createdAt completedDate durationHours');

    let totalResolutionTime = 0;
    let countWithTime = 0;

    completedRequests.forEach((request) => {
      if (request.durationHours) {
        totalResolutionTime += request.durationHours;
        countWithTime++;
      } else if (request.completedDate && request.createdAt) {
        const hours =
          (new Date(request.completedDate) - new Date(request.createdAt)) /
          (1000 * 60 * 60);
        totalResolutionTime += hours;
        countWithTime++;
      }
    });

    const averageResolutionTime =
      countWithTime > 0 ? totalResolutionTime / countWithTime : 0;

    // Total requests count
    const totalRequests = await MaintenanceRequest.countDocuments();

    // Active requests (new + in_progress)
    const activeRequests = await MaintenanceRequest.countDocuments({
      stage: { $in: ['new', 'in_progress'] },
    });

    res.json({
      requestsByTeam,
      requestsByCategory,
      averageResolutionTime: Math.round(averageResolutionTime * 100) / 100,
      totalRequests,
      activeRequests,
      completedRequests: completedRequests.length,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message || 'Server error',
    });
  }
};

module.exports = {
  getDashboardStats,
  getReportsStats,
};

