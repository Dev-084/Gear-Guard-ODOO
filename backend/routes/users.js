const express = require('express');
const router = express.Router();
const { getUsers, getUserById } = require('../controllers/userController');
const auth = require('../middleware/auth');

// All routes are protected
router.use(auth);

router.route('/').get(getUsers);
router.route('/:id').get(getUserById);

module.exports = router;

