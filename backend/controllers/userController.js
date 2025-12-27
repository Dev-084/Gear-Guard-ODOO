const User = require('../models/User');

// @desc    Get all users
// @route   GET /api/users
// @access  Private
const getUsers = async (req, res) => {
  try {
    const { role, team } = req.query;
    const query = {};

    // Privacy: Regular users cannot see other users' details
    if (req.user.role === 'user') {
      // Users can only see themselves
      query._id = req.user._id;
    } else if (req.user.role === 'technician') {
      // Technicians can see themselves and users in their team (if assigned)
      // For simplicity, technicians can see all users (can be restricted further)
      // Admin and manager can see all users
    }

    if (role) query.role = role;
    if (team) query.team = team;

    const users = await User.find(query)
      .select('-password')
      .populate('team', 'teamName')
      .sort({ fullName: 1 });

    res.json(users);
  } catch (error) {
    res.status(500).json({
      message: error.message || 'Server error',
    });
  }
};

// @desc    Get single user
// @route   GET /api/users/:id
// @access  Private
const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate('team', 'teamName');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Privacy: Regular users can only see their own details
    if (req.user.role === 'user' && user._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied. You can only view your own profile.' });
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({
      message: error.message || 'Server error',
    });
  }
};

module.exports = {
  getUsers,
  getUserById,
};

