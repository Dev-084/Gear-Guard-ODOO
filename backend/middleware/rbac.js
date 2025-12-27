/**
 * Role-Based Access Control Middleware
 * Provides permission checking utilities for different user roles
 */

const User = require('../models/User');
const Equipment = require('../models/Equipment');
const MaintenanceRequest = require('../models/MaintenanceRequest');
const MaintenanceTeam = require('../models/MaintenanceTeam');

// Role hierarchy: ADMIN > MANAGER > TECHNICIAN > USER
const ROLES = {
  ADMIN: 'admin',
  MANAGER: 'manager',
  TECHNICIAN: 'technician',
  USER: 'user',
};

const ROLE_HIERARCHY = {
  [ROLES.ADMIN]: 4,
  [ROLES.MANAGER]: 3,
  [ROLES.TECHNICIAN]: 2,
  [ROLES.USER]: 1,
};

/**
 * Check if user has required role or higher
 */
const hasRole = (user, requiredRole) => {
  if (!user || !user.role) return false;
  const userLevel = ROLE_HIERARCHY[user.role] || 0;
  const requiredLevel = ROLE_HIERARCHY[requiredRole] || 0;
  return userLevel >= requiredLevel;
};

/**
 * Check if user is admin
 */
const isAdmin = (user) => {
  return user && user.role === ROLES.ADMIN;
};

/**
 * Check if user is manager or higher
 */
const isManagerOrAbove = (user) => {
  return hasRole(user, ROLES.MANAGER);
};

/**
 * Check if user is technician or higher
 */
const isTechnicianOrAbove = (user) => {
  return hasRole(user, ROLES.TECHNICIAN);
};

/**
 * Check if user can access equipment
 */
const canAccessEquipment = async (user, equipmentId) => {
  if (isAdmin(user)) return true;

  const equipment = await Equipment.findById(equipmentId)
    .populate('assignedTo')
    .populate('maintenanceTeam');

  if (!equipment) return false;

  // Manager can access equipment in their department/team
  if (user.role === ROLES.MANAGER) {
    // Check if equipment is in manager's team or department
    if (equipment.maintenanceTeam && user.team) {
      return equipment.maintenanceTeam._id.toString() === user.team.toString();
    }
    return false;
  }

  // Technician can access equipment assigned to them or their team
  if (user.role === ROLES.TECHNICIAN) {
    if (equipment.assignedTo && equipment.assignedTo._id.toString() === user._id.toString()) {
      return true;
    }
    if (equipment.maintenanceTeam && user.team) {
      return equipment.maintenanceTeam._id.toString() === user.team.toString();
    }
    return false;
  }

  // User can only access equipment assigned to them
  if (user.role === ROLES.USER) {
    if (equipment.assignedTo && equipment.assignedTo._id.toString() === user._id.toString()) {
      return true;
    }
    // Check if equipment is in their department (shared resources)
    // This would require department matching logic
    return false;
  }

  return false;
};

/**
 * Check if user can access request
 */
const canAccessRequest = async (user, requestId) => {
  if (isAdmin(user)) return true;

  const request = await MaintenanceRequest.findById(requestId)
    .populate('equipment')
    .populate('maintenanceTeam')
    .populate('assignedTo')
    .populate('requestedBy');

  if (!request) return false;

  // Manager can access requests for their team
  if (user.role === ROLES.MANAGER) {
    if (request.maintenanceTeam && user.team) {
      return request.maintenanceTeam._id.toString() === user.team.toString();
    }
    return false;
  }

  // Technician can access requests assigned to them or their team
  if (user.role === ROLES.TECHNICIAN) {
    if (request.assignedTo && request.assignedTo._id.toString() === user._id.toString()) {
      return true;
    }
    if (request.maintenanceTeam && user.team) {
      return request.maintenanceTeam._id.toString() === user.team.toString();
    }
    return false;
  }

  // User can only access their own requests
  if (user.role === ROLES.USER) {
    return request.requestedBy && request.requestedBy._id.toString() === user._id.toString();
  }

  return false;
};

/**
 * Check if user can access team
 */
const canAccessTeam = async (user, teamId) => {
  if (isAdmin(user)) return true;

  // Manager can access their own team
  if (user.role === ROLES.MANAGER) {
    return user.team && user.team.toString() === teamId.toString();
  }

  // Technician can view their own team
  if (user.role === ROLES.TECHNICIAN) {
    return user.team && user.team.toString() === teamId.toString();
  }

  // Users cannot access team information
  return false;
};

/**
 * Get equipment query filter based on user role
 */
const getEquipmentQuery = async (user) => {
  if (isAdmin(user)) {
    return {}; // Admin sees all
  }

  if (user.role === ROLES.MANAGER) {
    // Manager sees equipment in their team
    if (user.team) {
      return { maintenanceTeam: user.team };
    }
    return { _id: null }; // No team = no equipment
  }

  if (user.role === ROLES.TECHNICIAN) {
    // Technician sees equipment assigned to them or their team
    if (user.team) {
      return {
        $or: [
          { assignedTo: user._id },
          { maintenanceTeam: user.team },
        ],
      };
    }
    return { assignedTo: user._id };
  }

  if (user.role === ROLES.USER) {
    // User sees equipment assigned to them
    return { assignedTo: user._id };
  }

  return { _id: null }; // No access
};

/**
 * Get request query filter based on user role
 */
const getRequestQuery = async (user) => {
  if (isAdmin(user)) {
    return {}; // Admin sees all
  }

  if (user.role === ROLES.MANAGER) {
    // WORKFLOW RULE: Manager sees requests for their team only
    if (user.team) {
      return { maintenanceTeam: user.team };
    }
    return { _id: null }; // No team = no requests
  }

  if (user.role === ROLES.TECHNICIAN) {
    // WORKFLOW RULE: Technician sees requests assigned to them, accepted by them, or unassigned in their team pool
    if (user.team) {
      return {
        $or: [
          { assignedTo: user._id },
          { acceptedBy: user._id },
          { assignedTo: null, maintenanceTeam: user.team }, // Unassigned requests in their team (pool)
          { maintenanceTeam: user.team, stage: { $in: ['new', 'in_progress'] } }, // Active requests in their team
        ],
      };
    }
    return {
      $or: [
        { assignedTo: user._id },
        { acceptedBy: user._id },
      ],
    };
  }

  if (user.role === ROLES.USER) {
    // User sees only their own requests
    return { requestedBy: user._id };
  }

  return { _id: null }; // No access
};

/**
 * Get team query filter based on user role
 */
const getTeamQuery = (user) => {
  if (isAdmin(user)) {
    return {}; // Admin sees all teams
  }

  if (user.role === ROLES.MANAGER || user.role === ROLES.TECHNICIAN) {
    // Manager and Technician see their own team
    if (user.team) {
      return { _id: user.team };
    }
    return { _id: null }; // No team = no access
  }

  // Users cannot see teams
  return { _id: null };
};

/**
 * Get user query filter based on user role
 */
const getUserQuery = (user) => {
  if (isAdmin(user)) {
    return {}; // Admin sees all users
  }

  if (user.role === ROLES.MANAGER) {
    // Manager sees users in their team
    if (user.team) {
      return { team: user.team };
    }
    return { _id: null };
  }

  if (user.role === ROLES.TECHNICIAN) {
    // Technician sees users in their team (colleagues)
    if (user.team) {
      return { team: user.team };
    }
    return { _id: user._id }; // Only themselves
  }

  if (user.role === ROLES.USER) {
    // User sees only themselves
    return { _id: user._id };
  }

  return { _id: null };
};

module.exports = {
  ROLES,
  ROLE_HIERARCHY,
  hasRole,
  isAdmin,
  isManagerOrAbove,
  isTechnicianOrAbove,
  canAccessEquipment,
  canAccessRequest,
  canAccessTeam,
  getEquipmentQuery,
  getRequestQuery,
  getTeamQuery,
  getUserQuery,
};

