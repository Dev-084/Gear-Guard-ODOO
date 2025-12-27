const express = require('express');
const router = express.Router();
const {
  getDashboardStats,
  getReportsStats,
} = require('../controllers/statisticsController');
const auth = require('../middleware/auth');

// All routes are protected
router.use(auth);

router.get('/dashboard', getDashboardStats);
router.get('/reports', getReportsStats);

module.exports = router;

