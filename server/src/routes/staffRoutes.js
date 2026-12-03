const express = require('express');
const router = express.Router();
const staffController = require('../controllers/staffController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

router.use(authenticate, authorizeRoles('staff'));

router.get('/tasks', staffController.getAssignedComplaints);
router.patch('/tasks/:id', upload.array('images', 5), staffController.updateTaskProgress);

module.exports = router;
