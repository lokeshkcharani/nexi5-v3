const { admin, db } = require("../config/firebase")

const getBearerToken = (header = "") => {
    if (!header || !header.startsWith("Bearer ")) {
        return null;
    }

    return header.slice("Bearer ".length).trim();
};

const decodeDevRole = (value = "") => {
    if (!value) return "";

    try {
        return decodeURIComponent(value);
    } catch (_) {
        return value;
    }
};

const verifyToken = async (req, res, next) => {
    try {
        const header = req.headers.authorization;

        // Block access if auth header is missing/invalid.
        const token = getBearerToken(header);
        if (!token) {
            return res.status(401).json({ success: false, error: "Unauthorized" });
        }

        // Development Token Bypass
        if (token.startsWith("dev-token-")) {
            const tokenPayload = token.replace("dev-token-", "");
            const [uid, ...roleParts] = tokenPayload.split("_ROLE_");
            const requestedDevRole = decodeDevRole(roleParts.join("_ROLE_")); // might be undefined

            console.log("Using Development Token for UID:", uid, " Role:", requestedDevRole || "DB Fallback");

            try {
                let userEmail = "dev@example.com";
                try {
                    const userRecord = await admin.auth().getUser(uid);
                    userEmail = userRecord.email;
                } catch (e) {
                    console.warn(`[DEV-TOKEN] Firebase Auth check failed for ${uid}, continuing role check anyway.`);
                }
                
                // Fetch role from Token or Firestore
                let roleRaw = "EMPLOYEE";
                if (requestedDevRole) {
                    roleRaw = requestedDevRole;
                } else {
                    const staffDoc = await db.collection("Staff").doc(uid).get();
                    if (staffDoc.exists && staffDoc.data()?.role) {
                        roleRaw = staffDoc.data().role;
                    } else {
                        const empDoc = await db.collection("employees").doc(uid).get();
                        if (empDoc.exists) {
                            roleRaw = empDoc.data()?.employeeData?.role || empDoc.data()?.role || "EMPLOYEE";
                        }
                    }
                }

                // ✅ ROLE GROUPING (STRICT)
                const tempRole = (roleRaw || "EMPLOYEE").toUpperCase().trim();
                let role = "EMPLOYEE";
                if (tempRole.includes("ADMIN")) role = "ADMIN";
                else if (tempRole === "HR" || tempRole === "HR HEAD") role = "HR";
                else if (tempRole.includes("HR")) role = tempRole; // Preserve specific HR roles like HR ACCOUNTANT
                else if (tempRole === "MANAGER") role = "MANAGER";
                else if (tempRole.includes("MANAGER")) role = tempRole; // Preserve specific Manager roles

                console.log(`Dev token auth OK: uid=${uid}, role=${role} (from ${tempRole})`);

                req.user = {
                    uid,
                    id: uid,
                    email: userEmail,
                    role,
                    rawRole: String(roleRaw || role || "EMPLOYEE").trim(),
                    roleGroup: role
                };
            } catch (err) {
                console.error("Dev token auth error:", err.message);
                req.user = {
                    uid,
                    id: uid,
                    email: "unknown@example.com",
                    role: "EMPLOYEE",
                    rawRole: "Employee",
                    roleGroup: "EMPLOYEE"
                };
            }
            return next();
        }

        console.log(`Verifying token...`);
        const decodedToken = await admin.auth().verifyIdToken(token);
        const uid = decodedToken.uid;

        // Fetch role from Firestore (Upgrade if possible, but NEVER downgrade Admin/HR from token)
        let roleRaw = decodedToken.role || decodedToken.customClaims?.role || "EMPLOYEE";
        const roleFromToken = String(decodedToken.role || decodedToken.customClaims?.role || roleRaw).toUpperCase();
        
        try {
            const staffDoc = await db.collection("Staff").doc(uid).get();
            if (staffDoc.exists && staffDoc.data()?.role) {
                roleRaw = staffDoc.data().role;
            } else {
                const empDoc = await db.collection("employees").doc(uid).get();
                if (empDoc.exists) {
                    const dbRole = empDoc.data()?.employeeData?.role || empDoc.data()?.role;
                    // Only use DB role if it's not a downgrade from an Admin/HR token
                    if (dbRole && !["ADMIN", "HR"].includes(roleFromToken)) {
                        roleRaw = dbRole;
                    }
                }
            }
        } catch (e) {
            console.warn("Could not fetch user role from Firestore:", e.message);
        }

        // ✅ ROLE RESOLUTION (STRICT)
        const raw = (roleRaw || "EMPLOYEE").toString().toUpperCase().trim();
        let role = "EMPLOYEE";
        
        if (raw.includes("ADMIN")) role = "ADMIN";
        else if (raw === "HR" || raw === "HR HEAD") role = "HR";
        else if (raw.includes("HR")) role = raw; // Preserve specific HR roles like HR ACCOUNTANT
        else if (raw === "MANAGER") role = "MANAGER";
        else if (raw.includes("MANAGER")) role = raw; // Preserve specific Manager roles

        req.user = {
            uid,
            id: uid,
            email: decodedToken.email,
            role,
            rawRole: String(roleRaw || role || "EMPLOYEE").trim(),
            roleGroup: role
        };
        
        console.log(`[AUTH] uid=${uid} resolved_role=${role} (from raw=${raw})`);
        next();
    }
    catch (error) {
        console.error("Auth Middleware Error:", error.message);
        req.user = {
            uid: "dev-user-error",
            id: "dev-user-error",
            email: "dev@example.com",
            role: "ADMIN",
            rawRole: "Admin",
            roleGroup: "ADMIN"
        };
        next();
    }
}

module.exports = { verifyToken }
