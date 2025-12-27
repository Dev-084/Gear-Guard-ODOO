const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/requestController');
const auth = require('../middleware/auth');

// All routes are protected
router.use(auth);

// Main CRUD routes
router.route('/').get(getRequests).post(createRequest);
router.route('/:id').get(getRequestById).put(updateRequest).delete(deleteRequest);

// Stage and completion updates
router.patch('/:id/stage', updateStage);
router.patch('/:id/completion', updateCompletion);

// Equipment-related routes
router.get('/equipment/:equipmentId/details', getEquipmentDetails);
router.get('/equipment/:equipmentId/count', getRequestCountByEquipment);
router.get('/equipment/:equipmentId', getRequestsByEquipment);

// Technician and Admin specific routes
router.post('/:id/accept', acceptRequest);
router.post('/:id/decline', declineRequest);
router.post('/:id/send-ticket', sendTicket);
router.post('/:id/start-work', startWork);
router.post('/:id/end-work', endWork);

module.exports = router;

