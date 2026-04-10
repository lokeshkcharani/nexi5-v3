const express = require("express")
const router = express.Router();
const monitoringMiddleware = require('../middleware/monitoringMiddleware');
const { verifyToken } = require('../middleware/auth')
const { register: registerUser, login: loginUser, changePassword } = require('../controllers/authcontroller')
const { createEmployee, getemployee, getemployeebyid, updateemployee, deleteemployee, getEmployeeDocuments, getEmployeeTimeline } = require('../controllers/employeecontroller')
const { 
    checkin, 
    checkout, 
    applyleave, 
    approveleave, 
    rejectleave, 
    getLeaves, 
    getPendingLeaves, 
    getAttendanceStatus, 
    getAttendanceHistory, 
    getAttendanceHistoryByUid, 
    getAllAttendance,
    managerLeaveAction,
    hrLeaveAction,
    adminLeaveAction,
    cancelLeave
} = require('../controllers/attendancecontroller')
const { createpay, payslips, getPayrollHistory } = require('../controllers/payrollcontroller')
const { performance, getPerformanceHistory } = require('../controllers/performancecontroller')
const { addEvent, getEvents, updateEvent, deleteEvent } = require('../controllers/calendarcontroller')
const { getAnnouncements, createAnnouncement, deleteAnnouncement, updateAnnouncement } = require('../controllers/announcementcontroller')
const { getAllUsers, getManagers } = require('../controllers/usercontroller')


// Apply monitoring middleware to all sub-routes
router.use(monitoringMiddleware);

// Auth routes — matches frontend's { name, email, password, role }
router.post("/register", registerUser)
router.post("/login", loginUser)
router.post("/change-password", changePassword)

router.post("/employees",createEmployee)
router.get("/employees", getemployee)
router.get("/emp", getemployee)
router.get("/users", getAllUsers)
router.get("/managers", getManagers)
router.delete("/employees/:uid",verifyToken,deleteemployee)
router.post("/getemp",verifyToken,getemployee)
router.post("/getempbyid/:uid",verifyToken,getemployeebyid)
router.put('/update/:uid',verifyToken,updateemployee)
router.post('/checkin',verifyToken,checkin)
router.put('/checkout',verifyToken,checkout)
router.post('/applyleave',verifyToken,applyleave)
router.post('/approveleave/:leaveId',verifyToken,approveleave)
router.post('/rejectleave/:leaveId',verifyToken,rejectleave)

// NEW Multi-level Leave Action Routes
router.post('/leaves/manager-action/:id', verifyToken, managerLeaveAction)
router.post('/leaves/hr-action/:id', verifyToken, hrLeaveAction)
router.post('/leaves/admin-action/:id', verifyToken, adminLeaveAction)
router.post('/leaves/cancel/:id', verifyToken, cancelLeave)

router.get('/leaves',verifyToken,getLeaves)
router.get('/leaves/pending',verifyToken,getPendingLeaves)
router.get('/attendance/status',verifyToken,getAttendanceStatus)
router.get('/attendance/history',verifyToken,getAttendanceHistory)
router.get('/attendance', getAllAttendance)
router.get('/attendance/history/:uid',verifyToken,getAttendanceHistoryByUid)
router.post('/payroll',createpay)
router.post('/payslips',payslips)
router.post('/payroll',createpay)
router.post('/payslips',payslips)
router.post('/performance',performance)
router.get('/payroll/history/:uid',verifyToken,getPayrollHistory)
router.get('/performance/history/:uid',verifyToken,getPerformanceHistory)
router.get('/documents/:uid',verifyToken,getEmployeeDocuments)
router.get('/timeline/:uid',verifyToken,getEmployeeTimeline)

// Calendar Routes
router.post('/calendar/add-event', verifyToken, addEvent)
router.get('/calendar/events', verifyToken, getEvents)
router.put('/calendar/update-event/:id', verifyToken, updateEvent)
router.delete('/calendar/delete-event/:id', verifyToken, deleteEvent)

// Announcement Routes
router.get('/announcements', verifyToken, getAnnouncements)
router.post('/announcements', verifyToken, createAnnouncement)
router.put('/announcements/:id', verifyToken, updateAnnouncement)
router.delete('/announcements/:id', verifyToken, deleteAnnouncement)


// Advanced Attendance Analytics
const advancedAttendanceRoutes = require('./advancedAttendanceRoutes')
router.use('/attendance/advanced', advancedAttendanceRoutes)

// Company Project Management (NEW — isolated module)
const companyProjectRoutes = require('./companyProjectRoutes')
router.use('/company-projects', companyProjectRoutes)

// Project Staff Management (NEW - Batch Assignment)
const projectStaffRoutes = require('./projectStaffRoutes')
router.use('/company-projects', projectStaffRoutes) // Shared prefix for related functionality

// Asset Management Routes
const assetRoutes = require("./assetRoutes");
router.use("/assets-mgmt", assetRoutes);

// Task Management Routes (NEW - Isolated)
const taskRoutes = require("./taskRoutes");
router.use("/tasks", taskRoutes);



router.get('/me', verifyToken, (req, res) => {
    res.json({ success: true, user: req.user });
})

module.exports=router
///http -- get put post patch delete head options
