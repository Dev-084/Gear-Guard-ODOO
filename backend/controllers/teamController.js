const MaintenanceTeam = require('../models/MaintenanceTeam');
const User = require('../models/User');
const { getTeamQuery, isAdmin, canAccessTeam } = require('../middleware/rbac');

// @desc    Get all teams
// @route   GET /api/teams
// @access  Private
const getTeams = async (req, res) => {
  try {
    // Get query based on user role
    const query = getTeamQuery(req.user);
    
    // Users cannot see teams
    if (query._id === null && !isAdmin(req.user)) {
      return res.json([]);
    }

    const teams = await MaintenanceTeam.find(query)
      .populate('members', 'fullName email username')
      .populate('teamLead', 'fullName email username')
      .sort({ createdAt: -1 });

    res.json(teams);
  } catch (error) {
    res.status(500).json({
      message: error.message || 'Server error',
    });
  }
};

// @desc    Get single team
// @route   GET /api/teams/:id
// @access  Private
const getTeamById = async (req, res) => {
  try {
    const team = await MaintenanceTeam.findById(req.params.id)
      .populate('members', 'fullName email username role')
      .populate('teamLead', 'fullName email username role');

    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }

    // Check access permission
    const hasAccess = await canAccessTeam(req.user, req.params.id);
    if (!hasAccess) {
      return res.status(403).json({ message: 'Access denied. You do not have permission to view this team.' });
    }

    res.json(team);
  } catch (error) {
    res.status(500).json({
      message: error.message || 'Server error',
    });
  }
};

// @desc    Create team
// @route   POST /api/teams
// @access  Private
const createTeam = async (req, res) => {
  try {
    // Only Admin can create teams
    if (!isAdmin(req.user)) {
      return res.status(403).json({ 
        message: 'Access denied. Only administrators can create teams.' 
      });
    }

    const team = await MaintenanceTeam.create(req.body);

    const populatedTeam = await MaintenanceTeam.findById(team._id)
      .populate('members', 'fullName email username')
      .populate('teamLead', 'fullName email username');

    res.status(201).json(populatedTeam);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        message: 'Team name already exists',
      });
    }
    res.status(500).json({
      message: error.message || 'Server error',
    });
  }
};

// @desc    Update team
// @route   PUT /api/teams/:id
// @access  Private
const updateTeam = async (req, res) => {
  try {
    const team = await MaintenanceTeam.findById(req.params.id);

    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }

    // Only Admin can update teams
    if (!isAdmin(req.user)) {
      return res.status(403).json({ 
        message: 'Access denied. Only administrators can update teams.' 
      });
    }

    const updatedTeam = await MaintenanceTeam.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      }
    )
      .populate('members', 'fullName email username')
      .populate('teamLead', 'fullName email username');

    res.json(updatedTeam);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        message: 'Team name already exists',
      });
    }
    res.status(500).json({
      message: error.message || 'Server error',
    });
  }
};

// @desc    Delete team
// @route   DELETE /api/teams/:id
// @access  Private
const deleteTeam = async (req, res) => {
  try {
    // Only Admin can delete teams
    if (!isAdmin(req.user)) {
      return res.status(403).json({ 
        message: 'Access denied. Only administrators can delete teams.' 
      });
    }

    const team = await MaintenanceTeam.findById(req.params.id);

    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }

    await team.deleteOne();

    res.json({ message: 'Team removed' });
  } catch (error) {
    res.status(500).json({
      message: error.message || 'Server error',
    });
  }
};

// @desc    Add member to team
// @route   POST /api/teams/:id/members
// @access  Private
const addMember = async (req, res) => {
  try {
    // Only Admin can add members to teams
    if (!isAdmin(req.user)) {
      return res.status(403).json({ 
        message: 'Access denied. Only administrators can add members to teams.' 
      });
    }

    const { userId } = req.body;
    const team = await MaintenanceTeam.findById(req.params.id);

    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }

    if (!team.members.includes(userId)) {
      team.members.push(userId);
      // Also update user's team assignment
      await User.findByIdAndUpdate(userId, { team: team._id });
      await team.save();
    }

    const populatedTeam = await MaintenanceTeam.findById(team._id)
      .populate('members', 'fullName email username')
      .populate('teamLead', 'fullName email username');

    res.json(populatedTeam);
  } catch (error) {
    res.status(500).json({
      message: error.message || 'Server error',
    });
  }
};

// @desc    Remove member from team
// @route   DELETE /api/teams/:id/members/:userId
// @access  Private
const removeMember = async (req, res) => {
  try {
    // Only Admin can remove members from teams
    if (!isAdmin(req.user)) {
      return res.status(403).json({ 
        message: 'Access denied. Only administrators can remove members from teams.' 
      });
    }

    const team = await MaintenanceTeam.findById(req.params.id);

    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }

    team.members = team.members.filter(
      (memberId) => memberId.toString() !== req.params.userId
    );
    // Also update user's team assignment
    await User.findByIdAndUpdate(req.params.userId, { team: null });
    await team.save();

    const populatedTeam = await MaintenanceTeam.findById(team._id)
      .populate('members', 'fullName email username')
      .populate('teamLead', 'fullName email username');

    res.json(populatedTeam);
  } catch (error) {
    res.status(500).json({
      message: error.message || 'Server error',
    });
  }
};

// @desc    Get all technicians by team
// @route   GET /api/teams/:id/technicians
// @access  Private
const getTechniciansByTeam = async (req, res) => {
  try {
    const team = await MaintenanceTeam.findById(req.params.id);

    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }

    // Get all members who are technicians or admins
    const technicians = await User.find({
      _id: { $in: team.members },
      role: { $in: ['technician', 'admin'] },
    })
      .select('fullName email username role')
      .sort({ fullName: 1 });

    res.json({
      teamId: team._id,
      teamName: team.teamName,
      technicians,
      count: technicians.length,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message || 'Server error',
    });
  }
};

module.exports = {
  getTeams,
  getTeamById,
  createTeam,
  updateTeam,
  deleteTeam,
  addMember,
  removeMember,
  getTechniciansByTeam,
};

