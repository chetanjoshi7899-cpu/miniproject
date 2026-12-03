const express = require('express');
const router = express.Router();
const complaintController = require('../controllers/complaintController');
const { authenticate, optionalAuth, authorizeRoles } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

router.get('/stats', complaintController.getPublicStats);
router.get('/check-duplicates', authenticate, complaintController.checkDuplicates);
router.get('/', optionalAuth, complaintController.getComplaints);
router.post(
  '/',
  authenticate,
  authorizeRoles('citizen', 'admin'),
  upload.array('images', 5),
  complaintController.createComplaint
);
router.get('/:id', optionalAuth, complaintController.getComplaintById);
router.post('/:id/upvote', authenticate, complaintController.toggleUpvote);
router.post('/:id/comments', authenticate, complaintController.addComment);

module.exports = router;
