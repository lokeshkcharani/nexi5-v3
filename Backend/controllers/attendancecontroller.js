const express=require("express")

const {db}= require("../config/firebase")
const cache = require("../config/cache");


const checkin = async (req, res, next) => {
  try {
    const uid = req.user?.uid;
    const { location, notes } = req.body || {};
    // 0. Timezone-aware date for Indian Standard Time (IST)
    const istOffset = 5.5 * 60 * 60 * 1000;
    const nowUTC = new Date();
    const localNow = new Date(nowUTC.getTime() + istOffset);
    const today = localNow.toISOString().split("T")[0];
    const docId = `${uid}_${today}`;
    // 1. Structural Deduplication (One record per day)
    const existing = await db.collection("attendance").doc(docId).get();
    if (existing.exists && existing.data()?.checkin) {
      return res.status(400).json({
        success: false,
        message: "Already checked in today",
        clockInTime: existing.data().checkin,
      });
    }

    // Fetch employee details for dual-write
    let name = "Unknown";
    let department = "Unknown";
    try {
      const empDoc = await db.collection("employees").doc(uid).get();
      if (empDoc.exists) {
        const empData = empDoc.data()?.employeeData || empDoc.data();
        name = empData.firstName ? `${empData.firstName} ${empData.lastName}`.trim() : empData.name || "Unknown";
        department = empData.department || "Unknown";
      } else {
        // Fallback for Staff collection members (HR, Admins, etc.)
        const staffDoc = await db.collection("Staff").doc(uid).get();
        if (staffDoc.exists) {
          const staffData = staffDoc.data();
          name = staffData.name || (staffData.firstName ? `${staffData.firstName} ${staffData.lastName}`.trim() : "Unknown");
          department = staffData.department || (staffData.role && staffData.role.startsWith("HR") ? "HR" : "General");
        }
      }
    } catch (e) {
      console.warn("Failed to fetch user details for checkin:", e);
    }

    // 2. Late Logic (after 09:30 AM IST)
    const hour = localNow.getHours();
    const minute = localNow.getMinutes();
    const isLate = hour > 9 || (hour === 9 && minute > 30);
    const status = isLate ? "late" : "present";

    const attendanceData = {
      employeeId: uid,
      name: name,
      role: req.user?.role || "Employee",
      department: department,
      date: today,
      month: today.slice(0, 7),
      checkin: nowUTC.toISOString(),
      checkout: null,
      totalHours: 0,
      status: status,
      isLate: isLate,
      isHalfDay: false,
      location: location || "office",
      notes: notes || "",
      createdAt: nowUTC.toISOString(),
    };

    await db.collection("attendance").doc(docId).set(attendanceData);

    // Dual-write strategy
    try {
      await db.collection("daily_attendance").doc(docId).set(attendanceData);
    } catch (e) {
      console.error("Failed to write to daily_attendance collection:", e);
    }

    // 3. Real-time Bridge
    const io = req.app.get("io");
    if (io) {
      io.emit("attendance:update", { 
        type: "checkin", 
        uid, 
        name: req.user?.name || "Employee",
        status: status,
        data: attendanceData // FULL PAYLOAD to avoid re-fetch
      });
    }

    res.status(201).json({
      success: true,
      message: "Check-in successful",
      data: attendanceData,
    });
  } catch (error) {
    next(error);
  }
};

const checkout = async (req, res, next) => {
  try {
    const uid = req.user?.uid;
    const istOffset = 5.5 * 60 * 60 * 1000;
    const nowUTC = new Date();
    const localToday = new Date(nowUTC.getTime() + istOffset);
    const today = localToday.toISOString().split("T")[0];
    const docId = `${uid}_${today}`;
    const attendanceRef = db.collection("attendance").doc(docId);
    const doc = await attendanceRef.get();
      
    if (!doc.exists || !doc.data()?.checkin) {
      return res.status(400).json({ success: false, message: "No check-in record found for today" });
    }

    if (doc.data()?.checkout) {
      return res.status(400).json({ success: false, message: "Already checked out today" });
    }

    const checkinTime = new Date(doc.data().checkin);
    const checkoutTime = nowUTC;
    const totalMs = checkoutTime.getTime() - checkinTime.getTime();
    const totalHours = parseFloat((totalMs / (1000 * 60 * 60)).toFixed(2));
    
    // Half-day logic (< 4 hours)
    const isHalfDay = totalHours < 4;
    const currentStatus = doc.data().status;
    let finalStatus = currentStatus;
    if (isHalfDay) finalStatus = "half-day";

    const updateData = {
      checkout: nowUTC.toISOString(),
      totalHours: totalHours,
      isHalfDay: isHalfDay,
      status: finalStatus,
      updatedAt: nowUTC.toISOString()
    };

    await attendanceRef.update(updateData);

    // Dual-write strategy
    try {
      await db.collection("daily_attendance").doc(docId).update(updateData);
    } catch (e) {
      console.error("Failed to update daily_attendance collection:", e);
    }

    // Real-time Bridge
    const io = req.app.get("io");
    if (io) {
      io.emit("attendance:update", { 
        type: "checkout", 
        uid, 
        name: req.user?.name || "Employee",
        totalHours,
        status: finalStatus,
        data: { ...doc.data(), ...updateData } // FULL PAYLOAD
      });
    }

    res.status(200).json({
      success: true,
      message: "Check-out successful",
      data: { ...doc.data(), ...updateData }
    });
  } catch (error) {
    next(error);
  }
};

const applyleave = async (req, res, next) => {
    const { type, startDate, endDate, reason } = req.body;
    const uid = req.user.uid;
    const role = req.user.role;

    try {
        const employeeData = await db.collection("employees").doc(uid).get();
        const mData = employeeData.data() || {};
        const employeeName = mData.name || mData.employeeData?.name || req.user.name || "Unknown";
        const department = mData.department || mData.employeeData?.department || "";

        let status = "Pending";
        let currentApproverRole = "Manager";
        let approvalLevel = 1;

        const upperRole = String(role || "").toUpperCase();
        // Standard Manager OR specific HR sub-roles (except Head) should go to HR
        if (upperRole === "MANAGER" || upperRole === "HR ACCOUNTANT" || upperRole === "HR RECRUITER") {
            approvalLevel = 2;
            currentApproverRole = "HR";
            status = "Sent to HR";
        }
        // Admin or HR Head requests should probably go to Admin for final word? 
        // Or just HR Head as standard Level 2 if Admin is the final boss.
        else if (upperRole === "HR" || upperRole === "HR HEAD" || upperRole === "ADMIN") {
            approvalLevel = 2; // Keep it simple: everything top-level is ready for HR/Admin oversight
            currentApproverRole = "HR";
            status = "Sent to HR";
        }

        const leaveData = {
            uid,
            employeeId: uid,
            applicantRole: role,
            employeeName: employeeName || "Unknown",
            department: department || "",
            type: type || "Casual Leave",
            startDate,
            endDate,
            reason,
            status,
            currentApproverRole,
            approvalLevel,
            history: [],
            appliedOn: new Date().toISOString().split("T")[0],
            createdAt: new Date().toISOString()
        };

        await db.collection("leaves").add(leaveData);
        res.status(201).json({ success: true, message: "Applied successfully", data: leaveData });
    } catch (error) { 
        console.error("applyleave Error:", error);
        next(error); 
    }
}

/**
 * NEW: Manager Leave Action
 * POST /api/leaves/manager-action/:id
 */
const managerLeaveAction = async (req, res, next) => {
    try {
        const { name } = req.user;
        const role = String(req.user.role || "").toUpperCase();
        if (role !== "ADMIN" && role !== "MANAGER") {
            return res.status(403).json({ success: false, error: "Unauthorized. Only Managers can perform this action." });
        }

        const { id } = req.params;
        const { action } = req.body; // "approve", "reject", "send_to_hr"
        const leaveRef = db.collection("leaves").doc(id);
        const doc = await leaveRef.get();

        if (!doc.exists) return res.status(404).json({ success: false, error: "Leave not found" });

        const data = doc.data();
        const start = new Date(data.startDate);
        const end = new Date(data.endDate);
        const days = Math.max(1, Math.round((end - start) / 864e5) + 1);

        let newStatus = data.status;
        let newApproverRole = data.currentApproverRole;
        let newLevel = data.approvalLevel;

        if (action === "approve") {
            if (days === 1) {
                newStatus = "Approved by Manager";
                newApproverRole = "None";
            } else {
                return res.status(400).json({ success: false, error: "Leaves > 1 day must be sent to HR." });
            }
        } else if (action === "send_to_hr") {
            newStatus = "Sent to HR";
            newApproverRole = "HR";
            newLevel = 2;
        } else if (action === "reject") {
            newStatus = "Rejected by Manager";
            newApproverRole = "None";
        }

        const historyItem = {
            action: action === "send_to_hr" ? "Sent to HR" : (action.charAt(0).toUpperCase() + action.slice(1)),
            by: "Manager",
            name: name || "Unknown",
            date: new Date().toISOString()
        };

        await leaveRef.update({
            status: newStatus,
            currentApproverRole: newApproverRole,
            approvalLevel: newLevel,
            history: [...(data.history || []), historyItem],
            updatedAt: new Date().toISOString()
        });

        res.json({ success: true, message: `Leave ${action} successfully`, status: newStatus });
    } catch (error) {
        next(error);
    }
};

/**
 * NEW: HR Leave Action
 * POST /api/leaves/hr-action/:id
 */
const hrLeaveAction = async (req, res, next) => {
    try {
        const { name } = req.user;
        const role = String(req.user.role || "").toUpperCase();
        const isHR = role === "ADMIN" || role.startsWith("HR");
        if (!isHR) {
            return res.status(403).json({ success: false, error: "Unauthorized. Only HR can perform this action." });
        }

        const { id } = req.params;
        const { action } = req.body; // "approve", "reject"
        const leaveRef = db.collection("leaves").doc(id);
        const doc = await leaveRef.get();

        if (!doc.exists) return res.status(404).json({ success: false, error: "Leave not found" });

        const data = doc.data();
        let newStatus = action === "approve" ? "Approved by HR" : "Rejected by HR";

        const historyItem = {
            action: action.charAt(0).toUpperCase() + action.slice(1),
            by: "HR",
            name: name || "Unknown",
            date: new Date().toISOString()
        };

        await leaveRef.update({
            status: newStatus,
            currentApproverRole: "None",
            history: [...(data.history || []), historyItem],
            updatedAt: new Date().toISOString()
        });

        res.json({ success: true, message: `Leave ${action} successfully`, status: newStatus });
    } catch (error) {
        next(error);
    }
};

/**
 * NEW: Admin Leave Action
 * POST /api/leaves/admin-action/:id
 */
const adminLeaveAction = async (req, res, next) => {
    try {
        const { name } = req.user;
        const role = String(req.user.role || "").toUpperCase();
        if (role !== "ADMIN") {
            return res.status(403).json({ success: false, error: "Unauthorized. Only Admin can perform this action." });
        }

        const { id } = req.params;
        const { action } = req.body; // "approve", "reject"
        const leaveRef = db.collection("leaves").doc(id);
        const doc = await leaveRef.get();

        if (!doc.exists) return res.status(404).json({ success: false, error: "Leave not found" });

        const data = doc.data();
        let newStatus = action === "approve" ? "Approved by Admin" : "Rejected by Admin";

        const historyItem = {
            action: action.charAt(0).toUpperCase() + action.slice(1),
            by: "Admin",
            name: name || "Unknown",
            date: new Date().toISOString()
        };

        await leaveRef.update({
            status: newStatus,
            currentApproverRole: "None",
            history: [...(data.history || []), historyItem],
            updatedAt: new Date().toISOString()
        });

        res.json({ success: true, message: `Leave ${action} successfully`, status: newStatus });
    } catch (error) {
        next(error);
    }
};

/**
 * NEW: Cancel Leave
 * POST /api/leaves/cancel/:id
 */
const cancelLeave = async (req, res, next) => {
    try {
        const { uid } = req.user;
        const { id } = req.params;
        const leaveRef = db.collection("leaves").doc(id);
        const doc = await leaveRef.get();

        if (!doc.exists) return res.status(404).json({ success: false, error: "Leave not found" });

        const data = doc.data();
        if (data.employeeId !== uid) {
            return res.status(403).json({ success: false, error: "You can only cancel your own leaves." });
        }

        const cancellableStatuses = ["Pending", "Sent to HR"];
        if (!cancellableStatuses.includes(data.status)) {
            return res.status(400).json({ success: false, error: `Cannot cancel leave in ${data.status} status.` });
        }

        await leaveRef.update({
            status: "Cancelled",
            updatedAt: new Date().toISOString()
        });

        res.json({ success: true, message: "Leave cancelled successfully" });
    } catch (error) {
        next(error);
    }
};


const approveleave = async (req, res, next) => {
    try {
        const { role } = req.user;
        if (role !== "Admin" && role !== "HR Head" && role !== "HR" && role !== "HR Accountant" && role !== "HR Recruiter") {
            return res.status(403).json({ error: "Unauthorized" });
        }
        
        const { leaveId } = req.params;
        const leaveRef = db.collection("leaves").doc(leaveId);
        const leaveDoc = await leaveRef.get();

        if (!leaveDoc.exists) {
            return res.status(404).json({
                success: false,
                message: "Leave request not found"
            });
        }

        await leaveRef.update({
            status: "Approved",
            updatedAt: new Date().toISOString()
        });

        const updatedDoc = await leaveRef.get();
        res.json({
            success: true,
            message: "Leave approved successfully",
            data: {
                id: updatedDoc.id,
                ...updatedDoc.data()
            }
        });
    } catch (error) {
        console.error("approveleave Error:", error);
        next(error);
    }
}


const rejectleave = async (req, res, next) => {
    try {
        const { role } = req.user;
        if (role !== "Admin" && role !== "HR Head" && role !== "HR" && role !== "HR Accountant" && role !== "HR Recruiter") {
            return res.status(403).json({ error: "Unauthorized" });
        }
        
        const { leaveId } = req.params;
        const leaveRef = db.collection("leaves").doc(leaveId);
        const leaveDoc = await leaveRef.get();

        if (!leaveDoc.exists) {
            return res.status(404).json({
                success: false,
                message: "Leave request not found"
            });
        }

        await leaveRef.update({
            status: "Rejected",
            updatedAt: new Date().toISOString()
        });

        const updatedDoc = await leaveRef.get();
        res.json({
            success: true,
            message: "Leave rejected successfully",
            data: {
                id: updatedDoc.id,
                ...updatedDoc.data()
            }
        });
    } catch (error) {
        console.error("rejectleave Error:", error);
        next(error);
    }
};

const getLeaves = async (req, res, next) => {
    try {
        const uid = req.user.uid;
        const roleRaw = String(req.user.role || "").toLowerCase();
        const isHrHead = roleRaw === "hr head" || roleRaw === "hr";
        const isHrAccountant = roleRaw.includes("accountant");
        const isManager = roleRaw === "manager" || isHrAccountant;
        const isAdmin = roleRaw === "admin";
        const isHr = isHrHead;

        const cacheKey = `leaves_${roleRaw}_${uid}`;
        const cached = cache.get(cacheKey);
        if (cached) return res.json({ success: true, data: cached, source: "cache" });

        console.log(`[DEBUG_PERMS] UID: ${uid} | RoleRaw: ${roleRaw} | isHR: ${isHr} | isManager: ${isManager} | isAdmin: ${isAdmin}`);

        let query = db.collection("leaves");

        let leaves = [];
        if (isAdmin) {
            // Admin only see HR Head leave requests (Privacy requirement)
            const snapshot = await query.get();
            leaves = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).filter(l => {
                // Always see your own
                if (l.employeeId === uid) return true;
                // Only see HR Head requests
                const applicantRole = String(l.applicantRole || "").toLowerCase();
                return applicantRole.includes("hr head");
            });
        } else if (isHr) {
            // HR sees their own leaves + leaves escalated to HR (Level >= 2 or explicitly HR role) or already processed
            const snapshot = await query.get();
            leaves = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).filter(l => {
                if (l.employeeId === uid) return true;
                if (!l.approvalLevel) return true; // Legacy leaves
                if (l.approvalLevel >= 2 || l.currentApproverRole === "HR") return true; // Escalated to HR/Admin
                if (l.status !== "Pending") return true; // Processed by Manager (Approved/Rejected)
                // If it's Pending and Level 1 AND NOT for HR, it's waiting for Manager
                return false;
            });
        } else if (isManager) {
            // Managers see their own + team leaves
            // 1. Resolve Manager Name robustly (Check both employees and Staff collections)
            let managerDoc = await db.collection("employees").doc(uid).get();
            let mData = managerDoc.exists ? managerDoc.data() : null;

            if (!mData) {
                // Check Staff collection (common for Managers/Admins/HR)
                const staffDoc = await db.collection("Staff").doc(uid).get();
                if (staffDoc.exists) mData = staffDoc.data();
            }

            const eData = mData?.employeeData || mData || {};
            
            // Robust name resolution
            let managerName = eData.name || mData?.name || "";
            if (!managerName && eData.firstName) {
                managerName = `${eData.firstName} ${eData.lastName || ""}`.trim();
            }
            if (!managerName) managerName = req.user.name || "";

            console.log(`[MANAGER_RESOLVE] UID: ${uid} -> ResolvedName: "${managerName}"`);

            // SAFETY: If managerName is basically empty, do NOT query the team.
            // This prevents matching everyone else who also has an empty manager field.
            if (!managerName || managerName.trim() === "") {
                console.log("[MANAGER_RESOLVE] ⚠️ Empty manager name. Skipping team query.");
                const snapshot = await query.where("employeeId", "==", uid).get();
                leaves = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            } else {
                const teamSnapshot1 = await db.collection("employees").where("manager", "==", managerName).get();
                const teamSnapshot2 = await db.collection("employees").where("employeeData.manager", "==", managerName).get();
                
                const teamUidsSet = new Set([
                    ...teamSnapshot1.docs.map(doc => doc.id),
                    ...teamSnapshot2.docs.map(doc => doc.id)
                ]);
                teamUidsSet.add(uid);
                
                const teamUids = Array.from(teamUidsSet);
                
                if (teamUids.length <= 30) {
                    const snapshot = await query.where("employeeId", "in", teamUids).get();
                    leaves = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                } else {
                    const allLeaves = await query.get();
                    leaves = allLeaves.docs.map(doc => ({ id: doc.id, ...doc.data() })).filter(l => teamUids.includes(l.employeeId));
                }
            }
        } else {
            // Employees only see their own
            const snapshot = await query.where("employeeId", "==", uid).get();
            leaves = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        }

        // Additive: map old leaves to default multi-level fields if missing
        leaves = leaves.map(l => ({
            ...l,
            currentApproverRole: l.currentApproverRole === undefined ? "HR" : l.currentApproverRole,
            approvalLevel: l.approvalLevel === undefined ? 2 : l.approvalLevel,
            history: l.history || []
        }));

        cache.set(cacheKey, leaves, 30); // 30 second cache for leaves

        res.json({ success: true, data: leaves, source: "database" });
    } catch (error) {
        console.error("[ERROR] getLeaves failed:", error);
        res.status(500).json({ success: false, error: "Internal Server Error", details: error.message });
    }
};

const getPendingLeaves = async (req, res, next) => {
    try {
        const leaves = await db.collection("leaves").where("status", "==", "pending").get();
        const data = await Promise.all(leaves.docs.map(async (doc) => {
            const leaveData = doc.data();
            const employeeDoc = await db.collection("employees").doc(leaveData.uid).get();
            const employeeData = employeeDoc.exists ? employeeDoc.data().employeeData : null;
            return {
                id: doc.id,
                ...leaveData,
                applicant: employeeData ? `${employeeData.firstName} ${employeeData.lastName}` : "Unknown"
            };
        }));
        res.json({
            success: true,
            data
        });
    } catch (error) {
        next(error);
    }
};

const getAttendanceStatus = async (req, res, next) => {
  try {
    console.log("Fetching attendance status for UID:", req.user?.uid);
    if (!req.user?.uid) {
      return res.status(401).json({ success: false, message: "User not authenticated" });
    }

    const today = new Date().toISOString().split("T")[0];
    const docId = `${req.user.uid}_${today}`;
    const doc = await db.collection("attendance").doc(docId).get();

    if (!doc.exists) {
      return res.json({
        success: true,
        isCheckedIn: false,
        data: null
      });
    }

    const data = doc.data();
    res.json({
      success: true,
      isCheckedIn: !!data.checkin && !data.checkout,
      data: data
    });
  } catch (error) {
    console.error("getAttendanceStatus Error:", error);
    next(error);
  }
};

const getAttendanceHistory = async (req, res, next) => {
  try {
    console.log("Fetching attendance history for UID:", req.user?.uid);
    const uid = req.user.uid;
    const snapshot = await db.collection("attendance")
      .where("employeeId", "==", uid)
      .get();

    const data = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    data.sort((a, b) => b.date.localeCompare(a.date));

    res.json({
      success: true,
      data: data
    });
  } catch (error) {
    console.error("getAttendanceHistory Error:", error);
    next(error);
  }
};

const getAttendanceHistoryByUid = async (req, res, next) => {
  try {
    const { uid } = req.params;
    console.log("Fetching attendance history for target UID:", uid);
    
    const snapshot = await db.collection("attendance")
      .where("employeeId", "==", uid)
      .get();

    const data = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    data.sort((a, b) => b.date.localeCompare(a.date));

    res.json({
      success: true,
      data: data
    });
  } catch (error) {
    console.error("getAttendanceHistoryByUid Error:", error);
    next(error);
  }
};

const getAllAttendance = async (req, res, next) => {
  try {
    const snapshot = await db.collection("attendance").get();
    const data = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    res.json({
      success: true,
      data
    });
  } catch (error) {
    console.error("getAllAttendance Error:", error);
    res.status(500).json({ success: false, message: "Error fetching attendance" });
  }
};

module.exports = { 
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
};



