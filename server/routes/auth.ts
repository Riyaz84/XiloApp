import express from "express";
import { storage } from "../storage.js";

const router = express.Router();

// Sync Firebase user with database
router.post("/sync", async (req, res) => {
  try {
    const { firebaseUid, email, firstName, lastName, profileImageUrl, provider } = req.body;

    if (!firebaseUid || !email) {
      return res.status(400).json({ error: "Firebase UID and email are required" });
    }

    // Check if user exists by Firebase UID
    let user = await storage.getUserByFirebaseUid(firebaseUid);

    if (!user) {
      // Create new user
      user = await storage.createUser({
        firebaseUid,
        email,
        firstName: firstName || null,
        lastName: lastName || null,
        profileImageUrl: profileImageUrl || null,
        provider: provider || null,
      });
    } else {
      // Update existing user info
      user = await storage.updateUser(user.id, {
        email,
        firstName: firstName || user.firstName,
        lastName: lastName || user.lastName,
        profileImageUrl: profileImageUrl || user.profileImageUrl,
        provider: provider || user.provider,
      });
    }

    res.json({ user });
  } catch (error) {
    console.error("Auth sync error:", error);
    res.status(500).json({ error: "Failed to sync user" });
  }
});

// Get current user by Firebase UID
router.get("/user", async (req, res) => {
  try {
    const { firebaseUid } = req.query;

    if (!firebaseUid || typeof firebaseUid !== 'string') {
      return res.status(400).json({ error: "Firebase UID is required" });
    }

    const user = await storage.getUserByFirebaseUid(firebaseUid);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json({ user });
  } catch (error) {
    console.error("Get user error:", error);
    res.status(500).json({ error: "Failed to get user" });
  }
});

export default router;