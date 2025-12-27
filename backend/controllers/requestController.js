const MaintenanceRequest = require('../models/MaintenanceRequest');
const Equipment = require('../models/Equipment');
const {
  notifyAssignment,
  notifyCompletion,
} = require('../utils/notificationHelper');
const { 
  getRequestQuery, 
  canAccessRequest, 
  isAdmin, 
  isManagerOrAbove 
} = require('../middleware/rbac');

// @desc    Get all maintenance requests
// @route   GET /api/requests
// @access  Private
const getRequests = async (req, res) => {
  try {
    const {
      stage,
      priority,
      requestType,
      maintenanceTeam,
      assignedTo,
      equipment,
      search,
      page = 1,
      limit = 10,
    } = req.query;

    // Get base query based on user role
    const baseQuery = await getRequestQuery(req.user);
    
    // If user has no access, return empty result
    if (baseQuery._id === null && !isAdmin(req.user)) {
      return res.json({
        requests: [],
        totalPages: 0,
        currentPage: parseInt(page),
        total: 0,
      });
    }

    const query = { ...baseQuery };

    // Apply filters
    if (stage) query.stage = stage;
    if (priority) query.priority = priority;
    if (requestType) query.requestType = requestType;
    
    // Manager can only filter by their team
    if (maintenanceTeam) {
      if (req.user.role === 'manager' && req.user.team) {
        if (maintenanceTeam !== req.user.team.toString()) {
          return res.status(403).json({ message: 'Access denied. You can only view your team\'s requests.' });
        }
      }
      query.maintenanceTeam = maintenanceTeam;
    }
    
    // Technician can only filter by themselves
    if (assignedTo) {
      if (req.user.role === 'technician' && assignedTo !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Access denied. You can only view requests assigned to you.' });
      }
      query.assignedTo = assignedTo;
    }
    
    if (equipment) query.equipment = equipment;
    
    if (search) {
      // Case-sensitive search
      const searchQuery = {
        $or: [
          { subject: { $regex: search } },
          { description: { $regex: search } },
        ],
      };
      // Merge with existing $or if present
      if (query.$or) {
        query.$and = [query.$or, searchQuery];
        delete query.$or;
      } else {
        Object.assign(query, searchQuery);
      }
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    let requests = await MaintenanceRequest.find(query)
      .populate('equipment', 'equipmentName serialNumber category location')
      .populate('maintenanceTeam', 'teamName')
      .populate('requestedBy', 'fullName email username')
      .populate('assignedTo', 'fullName email username')
      .populate('acceptedBy', 'fullName email username')
      .populate('ticketSentBy', 'fullName email username')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Privacy: Users cannot see technician details, only team name
    if (req.user.role === 'user') {
      requests = requests.map(req => {
        const reqObj = req.toObject();
        // Remove technician personal details
        if (reqObj.assignedTo) {
          reqObj.assignedTo = {
            _id: reqObj.assignedTo._id,
            fullName: 'Assigned to ' + reqObj.maintenanceTeam?.teamName || 'Team',
          };
        }
        // Remove location for users
        if (reqObj.equipment && reqObj.equipment.location) {
          delete reqObj.equipment.location;
        }
        return reqObj;
      });
    }

    const total = await MaintenanceRequest.countDocuments(query);

    res.json({
      requests,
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

// @desc    Get single maintenance request
// @route   GET /api/requests/:id
// @access  Private
const getRequestById = async (req, res) => {
  try {
    const request = await MaintenanceRequest.findById(req.params.id)
      .populate('equipment', 'equipmentName serialNumber category department location')
      .populate('maintenanceTeam', 'teamName description')
      .populate('requestedBy', 'fullName email username')
      .populate('assignedTo', 'fullName email username')
      .populate('acceptedBy', 'fullName email username')
      .populate('ticketSentBy', 'fullName email username');

    if (!request) {
      return res.status(404).json({ message: 'Maintenance request not found' });
    }

    // Role-based access control
    if (req.user.role === 'user') {
      // Users can only see their own requests
      if (request.requestedBy._id.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Access denied. You can only view your own requests.' });
      }
    } else if (req.user.role === 'technician') {
      // Technicians can see requests assigned to them, unassigned, or accepted by them
      const isAssigned = request.assignedTo && request.assignedTo._id.toString() === req.user._id.toString();
      const isAccepted = request.acceptedBy && request.acceptedBy._id.toString() === req.user._id.toString();
      const isUnassigned = !request.assignedTo;
      
      if (!isAssigned && !isAccepted && !isUnassigned) {
        return res.status(403).json({ message: 'Access denied. You can only view requests assigned to you or unassigned requests.' });
      }
    }
    // Admin and manager can see all requests

    res.json(request);
  } catch (error) {
    res.status(500).json({
      message: error.message || 'Server error',
    });
  }
};

// @desc    Get equipment details for auto-fill
// @route   GET /api/requests/equipment/:equipmentId/details
// @access  Private
const getEquipmentDetails = async (req, res) => {
  try {
    const equipment = await Equipment.findById(req.params.equipmentId)
      .populate('maintenanceTeam', 'teamName')
      .populate('defaultTechnician', 'fullName email');

    if (!equipment) {
      return res.status(404).json({ message: 'Equipment not found' });
    }

    res.json({
      equipmentCategory: equipment.category,
      maintenanceTeam: equipment.maintenanceTeam?._id || null,
      maintenanceTeamName: equipment.maintenanceTeam?.teamName || null,
      defaultTechnician: equipment.defaultTechnician?._id || null,
      defaultTechnicianName: equipment.defaultTechnician?.fullName || null,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message || 'Server error',
    });
  }
};

// @desc    Create maintenance request
// @route   POST /api/requests
// @access  Private
const createRequest = async (req, res) => {
  const session = await MaintenanceRequest.db.startSession();
  session.startTransaction();

  try {
    // WORKFLOW RULE: Only Users and Managers can create requests (Technicians receive them, not create)
    if (req.user.role === 'technician') {
      await session.abortTransaction();
      return res.status(403).json({ 
        message: 'Access denied. Technicians cannot create requests. They receive and accept requests assigned to them.' 
      });
    }

    // WORKFLOW RULE: Equipment is required for auto-fill
    if (!req.body.equipment) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Equipment is required' });
    }

    // Auto-fill logic: Fetch equipment and populate related fields
    const equipment = await Equipment.findById(req.body.equipment)
      .populate('maintenanceTeam')
      .populate('defaultTechnician')
      .session(session);

    if (!equipment) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Equipment not found' });
    }

    // Prevent new requests for scrapped equipment
    if (equipment.status === 'scrapped') {
      await session.abortTransaction();
      return res.status(400).json({
        message: 'Cannot create request for scrapped equipment',
      });
    }

    // WORKFLOW RULE: Auto-fill equipment category from equipment record
    req.body.equipmentCategory = equipment.category;

    // WORKFLOW RULE: Auto-fill maintenance team from equipment record
    if (!equipment.maintenanceTeam) {
      await session.abortTransaction();
      return res.status(400).json({
        message: 'Equipment must have a maintenance team assigned',
      });
    }
    req.body.maintenanceTeam = equipment.maintenanceTeam._id;

    // WORKFLOW RULE: Request starts in "new" stage (default, but ensure it)
    req.body.stage = 'new';

    // WORKFLOW RULE: Do NOT auto-assign technician - let manager/technician assign themselves
    // Only set default technician as suggestion, but don't auto-assign
    // req.body.assignedTo should be null initially for Flow 1

    // Set requestedBy to current user
    req.body.requestedBy = req.user._id;

    // WORKFLOW RULE: For preventive requests, scheduledDate is required
    if (req.body.requestType === 'preventive' && !req.body.scheduledDate) {
      await session.abortTransaction();
      return res.status(400).json({
        message: 'Scheduled date is required for preventive maintenance requests',
      });
    }

    const request = await MaintenanceRequest.create([req.body], { session });
    const createdRequest = request[0];

    await session.commitTransaction();

    const populatedRequest = await MaintenanceRequest.findById(createdRequest._id)
      .populate('equipment', 'equipmentName serialNumber category location')
      .populate('maintenanceTeam', 'teamName')
      .populate('requestedBy', 'fullName email username')
      .populate('assignedTo', 'fullName email username');

    // Notify assigned technician only if auto-assigned (shouldn't happen in Flow 1)
    if (populatedRequest.assignedTo?._id) {
      notifyAssignment(populatedRequest._id, populatedRequest.assignedTo._id);
    }

    res.status(201).json(populatedRequest);
  } catch (error) {
    await session.abortTransaction();
    res.status(500).json({
      message: error.message || 'Server error',
    });
  } finally {
    session.endSession();
  }
};

// @desc    Update maintenance request
// @route   PUT /api/requests/:id
// @access  Private
const updateRequest = async (req, res) => {
  const session = await MaintenanceRequest.db.startSession();
  session.startTransaction();

  try {
    const oldRequest = await MaintenanceRequest.findById(req.params.id).session(session);
    
    if (!oldRequest) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Maintenance request not found' });
    }

    // Role-based access control
    if (req.user.role === 'user') {
      // Users can only update their own requests and only certain fields
      if (oldRequest.requestedBy.toString() !== req.user._id.toString()) {
        await session.abortTransaction();
        return res.status(403).json({ message: 'Access denied. You can only update your own requests.' });
      }
      // Users can only update description and notes
      const allowedFields = ['description', 'notes'];
      Object.keys(req.body).forEach(key => {
        if (!allowedFields.includes(key)) {
          delete req.body[key];
        }
      });
    } else     if (req.user.role === 'technician') {
      // WORKFLOW RULE: Technicians can update status, notes, work times, and accept requests
      const allowedFields = ['stage', 'notes', 'workStartTime', 'workEndTime', 'durationHours', 'completedDate', 'assignedTo'];
      Object.keys(req.body).forEach(key => {
        if (!allowedFields.includes(key) && key !== 'acceptedBy' && key !== 'acceptedAt') {
          delete req.body[key];
        }
      });
      
      // WORKFLOW RULE: Technician can assign themselves (self-assignment)
      if (req.body.assignedTo === req.user._id.toString() || req.body.assignedTo === req.user._id) {
        // Allow self-assignment
        if (!oldRequest.acceptedBy) {
          req.body.acceptedBy = req.user._id;
          req.body.acceptedAt = new Date();
        }
        // WORKFLOW RULE: When assigned/accepted, move to in_progress
        if (oldRequest.stage === 'new') {
          req.body.stage = 'in_progress';
        }
      } else if (req.body.assignedTo && req.body.assignedTo !== req.user._id.toString()) {
        // Technician cannot assign to others
        delete req.body.assignedTo;
      }
    }

    if (req.user.role === 'manager') {
      // WORKFLOW RULE: Manager can assign requests to technicians in their team
      if (req.body.assignedTo) {
        // Verify technician is in manager's team
        const assignedUser = await require('../models/User').findById(req.body.assignedTo).session(session);
        if (assignedUser && assignedUser.team && req.user.team) {
          if (assignedUser.team.toString() !== req.user.team.toString()) {
            await session.abortTransaction();
            return res.status(403).json({ 
              message: 'Access denied. You can only assign requests to technicians in your team.' 
            });
          }
        }
        // WORKFLOW RULE: When manager assigns, move to in_progress
        if (oldRequest.stage === 'new' && req.body.assignedTo) {
          req.body.stage = 'in_progress';
        }
      }
    }
    // Admin can update all fields

    // If equipment is being changed, auto-fill related fields
    if (req.body.equipment) {
      const equipment = await Equipment.findById(req.body.equipment)
        .populate('maintenanceTeam')
        .populate('defaultTechnician')
        .session(session);

      if (!equipment) {
        await session.abortTransaction();
        return res.status(404).json({ message: 'Equipment not found' });
      }

      // Prevent updating to scrapped equipment
      if (equipment.status === 'scrapped') {
        await session.abortTransaction();
        return res.status(400).json({
          message: 'Cannot update request for scrapped equipment',
        });
      }

      // Auto-fill equipment category
      req.body.equipmentCategory = equipment.category;

      // Auto-fill maintenance team if not explicitly set
      if (!req.body.maintenanceTeam) {
        req.body.maintenanceTeam = equipment.maintenanceTeam?._id || null;
      }
    }

    const request = await MaintenanceRequest.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
        session,
      }
    )
      .populate('equipment', 'equipmentName serialNumber category location')
      .populate('maintenanceTeam', 'teamName')
      .populate('requestedBy', 'fullName email username')
      .populate('assignedTo', 'fullName email username')
      .populate('acceptedBy', 'fullName email username')
      .populate('ticketSentBy', 'fullName email username');

    if (!request) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Maintenance request not found' });
    }

    await session.commitTransaction();

    // Notify if assignment changed (outside transaction)
    if (
      req.body.assignedTo &&
      oldRequest &&
      oldRequest.assignedTo?.toString() !== req.body.assignedTo.toString()
    ) {
      notifyAssignment(request._id, req.body.assignedTo);
    }

    res.json(request);
  } catch (error) {
    await session.abortTransaction();
    res.status(500).json({
      message: error.message || 'Server error',
    });
  } finally {
    session.endSession();
  }
};

// @desc    Delete maintenance request
// @route   DELETE /api/requests/:id
// @access  Private
const deleteRequest = async (req, res) => {
  const session = await MaintenanceRequest.db.startSession();
  session.startTransaction();

  try {
    const request = await MaintenanceRequest.findById(req.params.id).session(session);

    if (!request) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Maintenance request not found' });
    }

    // Role-based access control
    if (req.user.role === 'user') {
      // Users can only delete their own requests
      if (request.requestedBy.toString() !== req.user._id.toString()) {
        await session.abortTransaction();
        return res.status(403).json({ message: 'Access denied. You can only delete your own requests.' });
      }
    } else if (req.user.role === 'technician') {
      // Technicians cannot delete requests
      await session.abortTransaction();
      return res.status(403).json({ message: 'Access denied. Technicians cannot delete requests.' });
    }
    // Admin and manager can delete any request

    await request.deleteOne({ session });

    await session.commitTransaction();

    res.json({ message: 'Maintenance request removed' });
  } catch (error) {
    await session.abortTransaction();
    res.status(500).json({
      message: error.message || 'Server error',
    });
  } finally {
    session.endSession();
  }
};

// @desc    Update request stage
// @route   PATCH /api/requests/:id/stage
// @access  Private
const updateStage = async (req, res) => {
  const session = await MaintenanceRequest.db.startSession();
  session.startTransaction();

  try {
    const { stage } = req.body;
    const validStages = ['new', 'in_progress', 'repaired', 'scrap'];

    if (!validStages.includes(stage)) {
      await session.abortTransaction();
      return res.status(400).json({
        message: 'Invalid stage. Must be one of: new, in_progress, repaired, scrap',
      });
    }

    const currentRequest = await MaintenanceRequest.findById(req.params.id).session(session);
    
    if (!currentRequest) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Maintenance request not found' });
    }

    // Role-based access control
    if (req.user.role === 'user') {
      // Users cannot change stage
      await session.abortTransaction();
      return res.status(403).json({ message: 'Access denied. Users cannot change request stage.' });
    } else if (req.user.role === 'technician') {
      // Technicians can only change stage for requests they accepted or are assigned to
      const isAssigned = currentRequest.assignedTo && currentRequest.assignedTo.toString() === req.user._id.toString();
      const isAccepted = currentRequest.acceptedBy && currentRequest.acceptedBy.toString() === req.user._id.toString();
      
      if (!isAssigned && !isAccepted) {
        await session.abortTransaction();
        return res.status(403).json({ message: 'Access denied. You can only update stages for requests assigned to you.' });
      }
    }

    const updateData = { stage };

    // If moving to repaired, set completedDate if not already set
    if (stage === 'repaired' && !req.body.completedDate) {
      updateData.completedDate = new Date();
    }

    // If moving from repaired to another stage, clear completedDate
    if (currentRequest.stage === 'repaired' && stage !== 'repaired') {
      updateData.completedDate = null;
      updateData.durationHours = null;
    }

    const request = await MaintenanceRequest.findByIdAndUpdate(
      req.params.id,
      updateData,
      {
        new: true,
        runValidators: true,
        session,
      }
    )
      .populate('equipment', 'equipmentName serialNumber category location')
      .populate('maintenanceTeam', 'teamName')
      .populate('requestedBy', 'fullName email username')
      .populate('assignedTo', 'fullName email username');

    if (!request) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Maintenance request not found' });
    }

    // Scrap Logic: If moving to scrap stage, update equipment
    if (stage === 'scrap' && request.equipment) {
      const equipment = await Equipment.findById(request.equipment._id).session(session);
      if (equipment && equipment.status !== 'scrapped') {
        const scrapNote = `Equipment scrapped on ${new Date().toLocaleDateString()} due to maintenance request: "${request.subject}". Request ID: ${request._id}`;
        
        // Update equipment status and add note
        equipment.status = 'scrapped';
        equipment.notes = equipment.notes
          ? `${equipment.notes}\n\n${scrapNote}`
          : scrapNote;
        await equipment.save({ session });
      }
    }

    await session.commitTransaction();

    // Notify completion if moving to repaired (outside transaction)
    if (stage === 'repaired' && request.requestedBy?._id) {
      notifyCompletion(
        request._id,
        request.assignedTo?._id,
        request.requestedBy._id
      );
    }

    res.json(request);
  } catch (error) {
    await session.abortTransaction();
    res.status(500).json({
      message: error.message || 'Server error',
    });
  } finally {
    session.endSession();
  }
};

// @desc    Update request duration and completion
// @route   PATCH /api/requests/:id/completion
// @access  Private
const updateCompletion = async (req, res) => {
  try {
    const existingRequest = await MaintenanceRequest.findById(req.params.id);
    
    if (!existingRequest) {
      return res.status(404).json({ message: 'Maintenance request not found' });
    }

    // WORKFLOW RULE: Only technicians can update completion (they do the work)
    if (req.user.role !== 'technician') {
      return res.status(403).json({ 
        message: 'Access denied. Only technicians can record completion and hours spent.' 
      });
    }

    // WORKFLOW RULE: Technician can only update their own assigned requests
    const isAssigned = existingRequest.assignedTo && existingRequest.assignedTo.toString() === req.user._id.toString();
    const isAccepted = existingRequest.acceptedBy && existingRequest.acceptedBy.toString() === req.user._id.toString();
    
    if (!isAssigned && !isAccepted) {
      return res.status(403).json({ 
        message: 'Access denied. You can only update completion for requests assigned to you.' 
      });
    }

    const { durationHours, completedDate, notes } = req.body;

    const updateData = {};

    // WORKFLOW RULE: Technician records hours spent (duration)
    if (durationHours !== undefined) {
      updateData.durationHours = durationHours;
    }

    if (completedDate !== undefined) {
      updateData.completedDate = completedDate;
    } else if (durationHours !== undefined && !completedDate) {
      // If duration is set but no completedDate, set it to now
      updateData.completedDate = new Date();
    }

    if (notes !== undefined) {
      updateData.notes = notes;
    }

    // WORKFLOW RULE: When completion data is set, move stage from "in_progress" to "repaired"
    const wasCompleted = updateData.completedDate && !req.body.keepStage;
    if (wasCompleted) {
      updateData.stage = 'repaired';
    }

    const updatedRequest = await MaintenanceRequest.findByIdAndUpdate(
      req.params.id,
      updateData,
      {
        new: true,
        runValidators: true,
      }
    )
      .populate('equipment', 'equipmentName serialNumber category')
      .populate('maintenanceTeam', 'teamName')
      .populate('requestedBy', 'fullName email')
      .populate('assignedTo', 'fullName email');

    if (!updatedRequest) {
      return res.status(404).json({ message: 'Maintenance request not found' });
    }

    // Notify completion
    if (wasCompleted && updatedRequest.requestedBy?._id) {
      notifyCompletion(
        updatedRequest._id,
        updatedRequest.assignedTo?._id,
        updatedRequest.requestedBy._id
      );
    }

    res.json(updatedRequest);
  } catch (error) {
    res.status(500).json({
      message: error.message || 'Server error',
    });
  }
};

// @desc    Get maintenance requests count for equipment
// @route   GET /api/requests/equipment/:equipmentId/count
// @access  Private
const getRequestCountByEquipment = async (req, res) => {
  try {
    const { equipmentId } = req.params;
    const { stage } = req.query;

    const query = { equipment: equipmentId };

    // If stage is provided, filter by stage (e.g., 'new', 'in_progress')
    // If not provided, count all non-completed requests (new + in_progress)
    if (stage) {
      query.stage = stage;
    } else {
      query.stage = { $in: ['new', 'in_progress'] };
    }

    const count = await MaintenanceRequest.countDocuments(query);

    res.json({ count, equipmentId });
  } catch (error) {
    res.status(500).json({
      message: error.message || 'Server error',
    });
  }
};

// @desc    Get maintenance requests by equipment
// @route   GET /api/requests/equipment/:equipmentId
// @access  Private
const getRequestsByEquipment = async (req, res) => {
  try {
    const { equipmentId } = req.params;
    const { stage } = req.query;

    const query = { equipment: equipmentId };

    // Role-based filtering
    if (req.user.role === 'user') {
      query.requestedBy = req.user._id;
    } else if (req.user.role === 'technician') {
      query.$or = [
        { assignedTo: req.user._id },
        { assignedTo: null },
        { acceptedBy: req.user._id },
      ];
    }

    if (stage) {
      query.stage = stage;
    }

    const requests = await MaintenanceRequest.find(query)
      .populate('requestedBy', 'fullName email username')
      .populate('assignedTo', 'fullName email username')
      .populate('maintenanceTeam', 'teamName')
      .populate('equipment', 'equipmentName serialNumber location')
      .sort({ createdAt: -1 });

    res.json(requests);
  } catch (error) {
    res.status(500).json({
      message: error.message || 'Server error',
    });
  }
};

// @desc    Accept a maintenance request (Technician)
// @route   POST /api/requests/:id/accept
// @access  Private (Technician)
const acceptRequest = async (req, res) => {
  const session = await MaintenanceRequest.db.startSession();
  session.startTransaction();

  try {
    const request = await MaintenanceRequest.findById(req.params.id).session(session);

    if (!request) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Maintenance request not found' });
    }

    // Only technicians can accept requests
    if (req.user.role !== 'technician') {
      await session.abortTransaction();
      return res.status(403).json({ message: 'Only technicians can accept requests' });
    }

    // Check if request is already accepted
    if (request.acceptedBy) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Request is already accepted' });
    }

    // WORKFLOW RULE: Check if request is in technician's team
    if (request.maintenanceTeam) {
      if (!req.user.team || request.maintenanceTeam.toString() !== req.user.team.toString()) {
        await session.abortTransaction();
        return res.status(403).json({ message: 'You can only accept requests from your team' });
      }
    }

    // WORKFLOW RULE: Technician can accept unassigned requests or requests assigned to them
    if (request.assignedTo && request.assignedTo.toString() !== req.user._id.toString()) {
      await session.abortTransaction();
      return res.status(403).json({ message: 'You can only accept requests assigned to you or unassigned requests from your team' });
    }

    // WORKFLOW RULE: Update request - assign to technician and move to in_progress
    request.acceptedBy = req.user._id;
    request.acceptedAt = new Date();
    if (!request.assignedTo) {
      request.assignedTo = req.user._id; // Self-assignment
    }
    // WORKFLOW RULE: When accepted, move from "new" to "in_progress"
    if (request.stage === 'new') {
      request.stage = 'in_progress';
    }

    await request.save({ session });

    await session.commitTransaction();

    const populatedRequest = await MaintenanceRequest.findById(request._id)
      .populate('equipment', 'equipmentName serialNumber category location')
      .populate('maintenanceTeam', 'teamName')
      .populate('requestedBy', 'fullName email username')
      .populate('assignedTo', 'fullName email username')
      .populate('acceptedBy', 'fullName email username');

    res.json(populatedRequest);
  } catch (error) {
    await session.abortTransaction();
    res.status(500).json({
      message: error.message || 'Server error',
    });
  } finally {
    session.endSession();
  }
};

// @desc    Send ticket for a request (Admin)
// @route   POST /api/requests/:id/send-ticket
// @access  Private (Admin)
const sendTicket = async (req, res) => {
  const session = await MaintenanceRequest.db.startSession();
  session.startTransaction();

  try {
    const request = await MaintenanceRequest.findById(req.params.id).session(session);

    if (!request) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Maintenance request not found' });
    }

    // Only admin can send tickets
    if (req.user.role !== 'admin') {
      await session.abortTransaction();
      return res.status(403).json({ message: 'Only admins can send tickets' });
    }

    // Update ticket status
    request.ticketSent = true;
    request.ticketSentAt = new Date();
    request.ticketSentBy = req.user._id;

    await request.save({ session });

    await session.commitTransaction();

    const populatedRequest = await MaintenanceRequest.findById(request._id)
      .populate('equipment', 'equipmentName serialNumber category location')
      .populate('maintenanceTeam', 'teamName')
      .populate('requestedBy', 'fullName email username')
      .populate('assignedTo', 'fullName email username')
      .populate('acceptedBy', 'fullName email username')
      .populate('ticketSentBy', 'fullName email username');

    res.json(populatedRequest);
  } catch (error) {
    await session.abortTransaction();
    res.status(500).json({
      message: error.message || 'Server error',
    });
  } finally {
    session.endSession();
  }
};

// @desc    Start work time tracking (Technician)
// @route   POST /api/requests/:id/start-work
// @access  Private (Technician)
const startWork = async (req, res) => {
  const session = await MaintenanceRequest.db.startSession();
  session.startTransaction();

  try {
    const request = await MaintenanceRequest.findById(req.params.id).session(session);

    if (!request) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Maintenance request not found' });
    }

    // Only technicians can start work
    if (req.user.role !== 'technician') {
      await session.abortTransaction();
      return res.status(403).json({ message: 'Only technicians can start work tracking' });
    }

    // Check if technician is assigned or accepted this request
    const isAssigned = request.assignedTo && request.assignedTo.toString() === req.user._id.toString();
    const isAccepted = request.acceptedBy && request.acceptedBy.toString() === req.user._id.toString();
    
    if (!isAssigned && !isAccepted) {
      await session.abortTransaction();
      return res.status(403).json({ message: 'You can only track work for requests assigned to you' });
    }

    // Update work start time
    request.workStartTime = new Date();
    if (request.stage === 'new') {
      request.stage = 'in_progress';
    }

    await request.save({ session });

    await session.commitTransaction();

    const populatedRequest = await MaintenanceRequest.findById(request._id)
      .populate('equipment', 'equipmentName serialNumber category location')
      .populate('maintenanceTeam', 'teamName')
      .populate('requestedBy', 'fullName email username')
      .populate('assignedTo', 'fullName email username')
      .populate('acceptedBy', 'fullName email username');

    res.json(populatedRequest);
  } catch (error) {
    await session.abortTransaction();
    res.status(500).json({
      message: error.message || 'Server error',
    });
  } finally {
    session.endSession();
  }
};

// @desc    End work time tracking (Technician)
// @route   POST /api/requests/:id/end-work
// @access  Private (Technician)
const endWork = async (req, res) => {
  const session = await MaintenanceRequest.db.startSession();
  session.startTransaction();

  try {
    const request = await MaintenanceRequest.findById(req.params.id).session(session);

    if (!request) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Maintenance request not found' });
    }

    // Only technicians can end work
    if (req.user.role !== 'technician') {
      await session.abortTransaction();
      return res.status(403).json({ message: 'Only technicians can end work tracking' });
    }

    // Check if technician is assigned or accepted this request
    const isAssigned = request.assignedTo && request.assignedTo.toString() === req.user._id.toString();
    const isAccepted = request.acceptedBy && request.acceptedBy.toString() === req.user._id.toString();
    
    if (!isAssigned && !isAccepted) {
      await session.abortTransaction();
      return res.status(403).json({ message: 'You can only track work for requests assigned to you' });
    }

    if (!request.workStartTime) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Work has not been started yet' });
    }

    // Calculate duration
    const workEndTime = new Date();
    const durationMs = workEndTime - request.workStartTime;
    const durationHours = durationMs / (1000 * 60 * 60); // Convert to hours

    // Update work end time and duration
    request.workEndTime = workEndTime;
    request.durationHours = durationHours;

    await request.save({ session });

    await session.commitTransaction();

    const populatedRequest = await MaintenanceRequest.findById(request._id)
      .populate('equipment', 'equipmentName serialNumber category location')
      .populate('maintenanceTeam', 'teamName')
      .populate('requestedBy', 'fullName email username')
      .populate('assignedTo', 'fullName email username')
      .populate('acceptedBy', 'fullName email username');

    res.json(populatedRequest);
  } catch (error) {
    await session.abortTransaction();
    res.status(500).json({
      message: error.message || 'Server error',
    });
  } finally {
    session.endSession();
  }
};

// @desc    Decline a maintenance request (Technician)
// @route   POST /api/requests/:id/decline
// @access  Private (Technician)
const declineRequest = async (req, res) => {
  const session = await MaintenanceRequest.db.startSession();
  session.startTransaction();

  try {
    const request = await MaintenanceRequest.findById(req.params.id).session(session);

    if (!request) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Maintenance request not found' });
    }

    // Only technicians can decline requests
    if (req.user.role !== 'technician') {
      await session.abortTransaction();
      return res.status(403).json({ message: 'Only technicians can decline requests' });
    }

    // Check if request is assigned to this technician
    if (request.assignedTo && request.assignedTo.toString() !== req.user._id.toString()) {
      await session.abortTransaction();
      return res.status(403).json({ message: 'You can only decline requests assigned to you' });
    }

    // Check if request is in technician's team
    if (request.maintenanceTeam) {
      if (!req.user.team || request.maintenanceTeam.toString() !== req.user.team.toString()) {
        await session.abortTransaction();
        return res.status(403).json({ message: 'You can only decline requests from your team' });
      }
    }

    // Unassign the request (goes back to pool)
    request.assignedTo = null;
    request.acceptedBy = null;
    request.acceptedAt = null;
    if (request.stage === 'in_progress' && request.workStartTime) {
      // If work was started, reset it
      request.workStartTime = null;
      request.workEndTime = null;
      request.durationHours = null;
      request.stage = 'new';
    }

    await request.save({ session });

    await session.commitTransaction();

    const populatedRequest = await MaintenanceRequest.findById(request._id)
      .populate('equipment', 'equipmentName serialNumber category location')
      .populate('maintenanceTeam', 'teamName')
      .populate('requestedBy', 'fullName email username')
      .populate('assignedTo', 'fullName email username');

    res.json(populatedRequest);
  } catch (error) {
    await session.abortTransaction();
    res.status(500).json({
      message: error.message || 'Server error',
    });
  } finally {
    session.endSession();
  }
};

module.exports = {
  getRequests,
  getRequestById,
  getEquipmentDetails,
  createRequest,
  updateRequest,
  deleteRequest,
  updateStage,
  updateCompletion,
  getRequestCountByEquipment,
  getRequestsByEquipment,
  acceptRequest,
  declineRequest,
  sendTicket,
  startWork,
  endWork,
};
