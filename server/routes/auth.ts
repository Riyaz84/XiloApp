import express from "express";
import { storage } from "../storage";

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
      // Check if user exists by email (for existing users without Firebase UID)
      try {
        // Try to create new user first
        user = await storage.createUser({
          firebaseUid,
          email,
          firstName: firstName || null,
          lastName: lastName || null,
          profileImageUrl: profileImageUrl || null,
          provider: provider || null,
        });
      } catch (emailError: any) {
        // If email already exists, find and update the existing user
        if (emailError.code === '23505' && emailError.constraint === 'users_email_unique') {
          // Use direct database query to find and update user by email
          const { db } = await import("../db");
          const { users } = await import("@shared/schema");
          const { eq } = await import("drizzle-orm");
          
          const [existingUser] = await db.select().from(users).where(eq(users.email, email));
          if (existingUser) {
            user = await storage.updateUser(existingUser.id, {
              firebaseUid,
              firstName: firstName || existingUser.firstName,
              lastName: lastName || existingUser.lastName,
              profileImageUrl: profileImageUrl || existingUser.profileImageUrl,
              provider: provider || existingUser.provider,
            });
          } else {
            throw emailError;
          }
        } else {
          throw emailError;
        }
      }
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