const { db } = require("../config/firebase");

const normalizeRole = (role = "") => String(role).toLowerCase().replace(/[_\-\s]+/g, " ").trim();
const canManageAnnouncements = (user = {}) => {
  const normalizedRawRole = normalizeRole(user.rawRole);
  const normalizedRole = normalizeRole(user.role);
  const roleGroup = String(user.roleGroup || "").toUpperCase().trim();
  const allowed =
    normalizedRawRole === "admin" ||
    normalizedRawRole === "hr head" ||
    normalizedRole === "admin" ||
    normalizedRole === "hr head" ||
    roleGroup === "ADMIN";

  console.log(
    `[ANNOUNCEMENT PERM CHECK] user.role=${user.role}, user.rawRole=${user.rawRole}, roleGroup=${roleGroup}, normalizedRawRole=${normalizedRawRole}, normalizedRole=${normalizedRole}, allowed=${allowed}`
  );

  return allowed;
};

/**
 * Get all announcements (authenticated users only)
 */
const getAnnouncements = async (req, res, next) => {
  try {
    if (!db) return res.status(500).json({ success: false, message: "DB not initialized" });
    const snapshot = await db.collection("announcements").orderBy("createdAt", "desc").get();
    const announcements = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.status(200).json({ success: true, data: announcements });
  } catch (error) { next(error); }
};

/**
 * Create a new announcement (Admin/HR Head only)
 */
const createAnnouncement = async (req, res, next) => {
  try {
    const { title, content, category, pinned } = req.body;
    if (!canManageAnnouncements(req.user)) {
      return res.status(403).json({ success: false, message: "Only Admin or HR Head can post" });
    }

    const newAnnouncement = {
      title, content, category: category || "General", pinned: !!pinned,
      author: req.user?.name || "HR Admin",
      authorId: req.user.uid,
      date: new Date().toISOString().split("T")[0],
      createdAt: new Date().toISOString()
    };
    const docRef = await db.collection("announcements").add(newAnnouncement);
    const savedAnnouncement = { id: docRef.id, ...newAnnouncement };

    const io = req.app.get("io");
    if (io) {
      io.emit("announcement-created", { announcement: savedAnnouncement });
    }

    res.status(201).json({ success: true, data: savedAnnouncement });
  } catch (error) { next(error); }
};

/**
 * Update an announcement (Admin/HR Head only)
 */
const updateAnnouncement = async (req, res, next) => {
  try {
    if (!canManageAnnouncements(req.user)) {
      return res.status(403).json({ success: false, message: "Only Admin or HR Head can edit" });
    }

    const { id } = req.params;
    const { title, content, category, pinned } = req.body;
    const docRef = db.collection("announcements").doc(id);
    const docSnap = await docRef.get();

    if (!docSnap.exists) {
      return res.status(404).json({ success: false, message: "Announcement not found" });
    }

    const existingAnnouncement = docSnap.data();
    const updatedAnnouncement = {
      title: title?.trim() || existingAnnouncement.title,
      content: content?.trim() || existingAnnouncement.content,
      category: category || existingAnnouncement.category || "General",
      pinned: typeof pinned === "boolean" ? pinned : !!existingAnnouncement.pinned,
      updatedAt: new Date().toISOString(),
      editedBy: req.user?.name || existingAnnouncement.author || "HR Admin",
      editedById: req.user?.uid || existingAnnouncement.authorId || null
    };

    await docRef.update(updatedAnnouncement);
    const savedAnnouncement = { id, ...existingAnnouncement, ...updatedAnnouncement };

    const io = req.app.get("io");
    if (io) {
      io.emit("announcement-updated", { announcement: savedAnnouncement });
    }

    res.status(200).json({ success: true, data: savedAnnouncement });
  } catch (error) { next(error); }
};

/**
 * Delete an announcement (Admin/HR Head only)
 */
const deleteAnnouncement = async (req, res, next) => {
  try {
    if (!canManageAnnouncements(req.user)) {
      return res.status(403).json({ success: false, message: "Only Admin or HR Head can delete" });
    }
    await db.collection("announcements").doc(req.params.id).delete();

    const io = req.app.get("io");
    if (io) {
      io.emit("announcement-deleted", { id: req.params.id });
    }

    res.status(200).json({ success: true, message: "Deleted successfully" });
  } catch (error) { next(error); }
};

module.exports = { getAnnouncements, createAnnouncement, deleteAnnouncement, updateAnnouncement };
