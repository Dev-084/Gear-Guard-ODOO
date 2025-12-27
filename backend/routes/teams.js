const express = require('express');
const router = express.Router();
const {
  getTeams,
  getTeamById,
  createTeam,
  updateTeam,
  deleteTeam,
  addMember,
  removeMember,
  getTechniciansByTeam,
} = require('../controllers/teamController');
const auth = require('../middleware/auth');

// All routes are protected
router.use(auth);

router.route('/').get(getTeams).post(createTeam);
router.route('/:id').get(getTeamById).put(updateTeam).delete(deleteTeam);
router.route('/:id/technicians').get(getTechniciansByTeam);
router.route('/:id/members').post(addMember);
router.route('/:id/members/:userId').delete(removeMember);

module.exports = router;

