import express from "express";
import { storage } from "../storage";

const router = express.Router();

// Sync Firebase user with database
router.post("/sync", async (req, res) => {
  try {
    console.log('Auth sync - Session exists:', !!req.session);
    console.log('Auth sync - Session ID:', req.sessionID);
    console.log('Auth sync - Current session data:', req.session);
    
    const { 
      firebaseUid, 
      email, 
      displayName,
      firstName, 
      lastName, 
      profileImageUrl, 
      provider,
      providerId,
      emailVerified,
      phoneNumber,
      isAnonymous,
      lastSignInTime,
      accountCreationTime,
      timezone,
      locale
    } = req.body;

    if (!firebaseUid || !email) {
      return res.status(400).json({ error: "Firebase UID and email are required" });
    }

    // Check if user exists by Firebase UID
    let user = await storage.getUserByFirebaseUid(firebaseUid);

    if (!user) {
      // Check if user exists by email (for existing users without Firebase UID)
      try {
        // Try to create new user first with comprehensive profile data
        user = await storage.createUser({
          firebaseUid,
          email,
          displayName: displayName || null,
          firstName: firstName || null,
          lastName: lastName || null,
          profileImageUrl: profileImageUrl || null,
          provider: provider || null,
          providerId: providerId || null,
          emailVerified: emailVerified || 0,
          phoneNumber: phoneNumber || null,
          isAnonymous: isAnonymous || 0,
          lastSignInTime: lastSignInTime ? new Date(lastSignInTime) : null,
          accountCreationTime: accountCreationTime ? new Date(accountCreationTime) : null,
          timezone: timezone || null,
          locale: locale || null,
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
              displayName: displayName || existingUser.displayName,
              firstName: firstName || existingUser.firstName,
              lastName: lastName || existingUser.lastName,
              profileImageUrl: profileImageUrl || existingUser.profileImageUrl,
              provider: provider || existingUser.provider,
              providerId: providerId || existingUser.providerId,
              emailVerified: emailVerified !== undefined ? emailVerified : existingUser.emailVerified,
              phoneNumber: phoneNumber || existingUser.phoneNumber,
              isAnonymous: isAnonymous !== undefined ? isAnonymous : existingUser.isAnonymous,
              lastSignInTime: lastSignInTime ? new Date(lastSignInTime) : existingUser.lastSignInTime,
              accountCreationTime: accountCreationTime ? new Date(accountCreationTime) : existingUser.accountCreationTime,
              timezone: timezone || existingUser.timezone,
              locale: locale || existingUser.locale,
            });
          } else {
            throw emailError;
          }
        } else {
          throw emailError;
        }
      }
    } else {
      // Update existing user info with comprehensive profile data
      user = await storage.updateUser(user.id, {
        email,
        displayName: displayName || user.displayName,
        firstName: firstName || user.firstName,
        lastName: lastName || user.lastName,
        profileImageUrl: profileImageUrl || user.profileImageUrl,
        provider: provider || user.provider,
        providerId: providerId || user.providerId,
        emailVerified: emailVerified !== undefined ? emailVerified : user.emailVerified,
        phoneNumber: phoneNumber || user.phoneNumber,
        isAnonymous: isAnonymous !== undefined ? isAnonymous : user.isAnonymous,
        lastSignInTime: lastSignInTime ? new Date(lastSignInTime) : user.lastSignInTime,
        accountCreationTime: accountCreationTime ? new Date(accountCreationTime) : user.accountCreationTime,
        timezone: timezone || user.timezone,
        locale: locale || user.locale,
      });
    }

    // Store user in session for other API routes to access
    if (req.session) {
      req.session.user = user;
      // Explicitly save the session to ensure persistence
      req.session.save((err: any) => {
        if (err) {
          console.error('Session save error:', err);
        }
        res.json({ user });
      });
    } else {
      console.error('Session not available in auth sync');
      res.json({ user });
    }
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