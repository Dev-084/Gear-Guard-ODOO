const Equipment = require('../models/Equipment');
const { getEquipmentQuery, isAdmin, canAccessEquipment } = require('../middleware/rbac');

// @desc    Get all equipment
// @route   GET /api/equipment
// @access  Private
const getEquipment = async (req, res) => {
  try {
    const {
      status,
      department,
      category,
      maintenanceTeam,
      assignedTo,
      search,
      page = 1,
      limit = 10,
    } = req.query;

    // Get base query based on user role
    const baseQuery = await getEquipmentQuery(req.user);
    
    // If user has no access, return empty result
    if (baseQuery._id === null && !isAdmin(req.user)) {
      return res.json({
        equipment: [],
        totalPages: 0,
        currentPage: parseInt(page),
        total: 0,
      });
    }

    const query = { ...baseQuery };

    // Apply filters (only if user has access)
    if (status) query.status = status;
    if (department) query.department = department;
    if (category) query.category = category;
    
    // Manager can only filter by their team
    if (maintenanceTeam) {
      if (req.user.role === 'manager' && req.user.team) {
        if (maintenanceTeam !== req.user.team.toString()) {
          return res.status(403).json({ message: 'Access denied. You can only view your team\'s equipment.' });
        }
      }
      query.maintenanceTeam = maintenanceTeam;
    }
    
    // Users can only filter by equipment assigned to them
    if (assignedTo) {
      if (req.user.role === 'user' && assignedTo !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Access denied. You can only view your own equipment.' });
      }
      query.assignedTo = assignedTo;
    }
    
    if (search) {
      // Case-sensitive search
      query.$or = [
        { equipmentName: { $regex: search } },
        { serialNumber: { $regex: search } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const equipment = await Equipment.find(query)
      .populate('assignedTo', 'fullName email username')
      .populate('maintenanceTeam', 'teamName')
      .populate('defaultTechnician', 'fullName email username')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Equipment.countDocuments(query);

    // For admin: Get which user requested equipment (from requests)
    let equipmentWithRequesters = equipment;
    if (isAdmin(req.user)) {
      const MaintenanceRequest = require('../models/MaintenanceRequest');
      const equipmentIds = equipment.map(eq => eq._id);
      const requests = await MaintenanceRequest.find({ 
        equipment: { $in: equipmentIds },
        stage: { $in: ['new', 'in_progress'] }
      })
        .populate('requestedBy', 'fullName email username')
        .select('equipment requestedBy');
      
      const requesterMap = {};
      requests.forEach(req => {
        if (!requesterMap[req.equipment.toString()]) {
          requesterMap[req.equipment.toString()] = [];
        }
        requesterMap[req.equipment.toString()].push(req.requestedBy);
      });

      equipmentWithRequesters = equipment.map(eq => {
        const eqObj = eq.toObject();
        eqObj.requestedBy = requesterMap[eq._id.toString()] || [];
        return eqObj;
      });
    }

    res.json({
      equipment: equipmentWithRequesters,
      totalPages: Math.ceil(total / parseInt(limit)),
      currentPage: parseInt(page),
      total,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message || 'Server error',
    });
  }
};

// @desc    Get single equipment
// @route   GET /api/equipment/:id
// @access  Private
const getEquipmentById = async (req, res) => {
  try {
    const equipment = await Equipment.findById(req.params.id)
      .populate('assignedTo', 'fullName email username')
      .populate('maintenanceTeam', 'teamName description')
      .populate('defaultTechnician', 'fullName email username');

    if (!equipment) {
      return res.status(404).json({ message: 'Equipment not found' });
    }

    // Check access permission
    const hasAccess = await canAccessEquipment(req.user, req.params.id);
    if (!hasAccess) {
      return res.status(403).json({ message: 'Access denied. You do not have permission to view this equipment.' });
    }

    // Users cannot see location details (privacy)
    const equipmentObj = equipment.toObject();
    if (req.user.role === 'user') {
      delete equipmentObj.location;
    }

    res.json(equipmentObj);
  } catch (error) {
    res.status(500).json({
      message: error.message || 'Server error',
    });
  }
};

// @desc    Create equipment
// @route   POST /api/equipment
// @access  Private
const createEquipment = async (req, res) => {
  try {
    // Only Admin and Manager can create equipment
    if (req.user.role !== 'admin' && req.user.role !== 'manager') {
      return res.status(403).json({ 
        message: 'Access denied. Only administrators and managers can create equipment.' 
      });
    }

    // Manager can only create equipment for their team
    if (req.user.role === 'manager') {
      if (!req.user.team) {
        return res.status(403).json({ 
          message: 'Access denied. You must be assigned to a team to create equipment.' 
        });
      }
      // Ensure equipment is assigned to manager's team
      if (req.body.maintenanceTeam && req.body.maintenanceTeam !== req.user.team.toString()) {
        return res.status(403).json({ 
          message: 'Access denied. You can only create equipment for your own team.' 
        });
      }
      // Auto-assign to manager's team if not specified
      if (!req.body.maintenanceTeam) {
        req.body.maintenanceTeam = req.user.team;
      }
    }

    const equipment = await Equipment.create(req.body);

    const populatedEquipment = await Equipment.findById(equipment._id)
      .populate('assignedTo', 'fullName email username')
      .populate('maintenanceTeam', 'teamName')
      .populate('defaultTechnician', 'fullName email username');

    res.status(201).json(populatedEquipment);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        message: 'Serial number already exists',
      });
    }
    res.status(500).json({
      message: error.message || 'Server error',
    });
  }
};

// @desc    Update equipment
// @route   PUT /api/equipment/:id
// @access  Private
const updateEquipment = async (req, res) => {
  try {
    const equipment = await Equipment.findById(req.params.id);

    if (!equipment) {
      return res.status(404).json({ message: 'Equipment not found' });
    }

    // Check access permission
    const hasAccess = await canAccessEquipment(req.user, req.params.id);
    if (!hasAccess) {
      return res.status(403).json({ message: 'Access denied. You do not have permission to edit this equipment.' });
    }

    // Role-based update restrictions
    if (req.user.role === 'user') {
      return res.status(403).json({ message: 'Access denied. Users cannot edit equipment.' });
    }

    if (req.user.role === 'technician') {
      // Technicians can only add notes
      const allowedFields = ['notes'];
      Object.keys(req.body).forEach(key => {
        if (!allowedFields.includes(key)) {
          delete req.body[key];
        }
      });
    }

    if (req.user.role === 'manager') {
      // Manager cannot change maintenance team (admin only)
      if (req.body.maintenanceTeam && req.body.maintenanceTeam !== equipment.maintenanceTeam.toString()) {
        return res.status(403).json({ 
          message: 'Access denied. Only administrators can change maintenance team assignments.' 
        });
      }
      // Manager cannot delete equipment
      if (req.body.status === 'scrapped') {
        return res.status(403).json({ 
          message: 'Access denied. Only administrators can mark equipment as scrapped.' 
        });
      }
    }

    const updatedEquipment = await Equipment.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      }
    )
      .populate('assignedTo', 'fullName email username')
      .populate('maintenanceTeam', 'teamName')
      .populate('defaultTechnician', 'fullName email username');

    res.json(updatedEquipment);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        message: 'Serial number already exists',
      });
    }
    res.status(500).json({
      message: error.message || 'Server error',
    });
  }
};

// @desc    Delete equipment
// @route   DELETE /api/equipment/:id
// @access  Private
const deleteEquipment = async (req, res) => {
  try {
    // Only Admin can delete equipment
    if (!isAdmin(req.user)) {
      return res.status(403).json({ 
        message: 'Access denied. Only administrators can delete equipment.' 
      });
    }

    const equipment = await Equipment.findById(req.params.id);

    if (!equipment) {
      return res.status(404).json({ message: 'Equipment not found' });
    }

    await equipment.deleteOne();

    res.json({ message: 'Equipment removed' });
  } catch (error) {
    res.status(500).json({
      message: error.message || 'Server error',
    });
  }
};

module.exports = {
  getEquipment,
  getEquipmentById,
  createEquipment,
  updateEquipment,
  deleteEquipment,
};

