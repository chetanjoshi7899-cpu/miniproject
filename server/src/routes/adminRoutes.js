const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

router.use(authenticate, authorizeRoles('admin'));

router.get('/analytics', adminController.getDashboardAnalytics);
router.get('/activities', adminController.getActivityLogs);
router.get('/export/:resource', adminController.exportDataCsv);

router.patch('/complaints/:id/status', adminController.updateComplaintStatus);
router.patch('/complaints/:id/assign', adminController.assignComplaint);
router.delete('/complaints/:id', adminController.removeComplaint);

router.get('/departments', adminController.getDepartments);
router.post('/departments', adminController.createDepartment);
router.patch('/departments/:id', adminController.updateDepartment);

router.get('/staff', adminController.getStaffList);
router.post('/staff', adminController.createStaff);

router.get('/users', adminController.getUsers);
router.get('/users/:id', adminController.getUserDetails);
router.patch('/users/:id', adminController.updateUser);
router.patch('/users/:id/toggle-status', adminController.toggleUserStatus);
router.delete('/users/:id', adminController.deleteUser);

router.get('/contact-messages', adminController.getContactMessages);
router.patch('/contact-messages/:id', adminController.updateContactMessage);
router.delete('/contact-messages/:id', adminController.deleteContactMessage);

module.exports = router;
