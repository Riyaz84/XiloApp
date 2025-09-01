import { Router } from "express";
import { db } from "../db";
import { emailThreads } from "@shared/schema";
import { eq, desc } from "drizzle-orm";
import { insertEmailThreadSchema } from "@shared/schema";
import { sendEmail, generateWelcomeEmail, generatePasswordResetEmail } from "../email-service";

const router = Router();

// Get all email threads for user
router.get("/", async (req: any, res) => {
  try {
    const userId = req.session.userId;

    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const threads = await db
      .select()
      .from(emailThreads)
      .where(eq(emailThreads.userId, userId))
      .orderBy(desc(emailThreads.updatedAt))
      .limit(50);

    res.json(threads);
  } catch (error) {
    console.error("Get email threads error:", error);
    res.status(500).json({ error: "Failed to fetch email threads" });
  }
});

// Get smart reply suggestions for thread
router.get("/smart-reply/:threadId", async (req: any, res) => {
  try {
    const { threadId } = req.params;
    const userId = req.session.userId;

    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // In a real app, this would use AI to generate smart replies
    // For now, returning mock suggestions
    const suggestions = [
      {
        text: "Thank you for the update. I'll review the documents and get back to you by Friday.",
        confidence: 0.9,
        tone: "professional"
      },
      {
        text: "Great progress! Let's schedule a follow-up meeting next week to discuss next steps.",
        confidence: 0.85,
        tone: "enthusiastic"
      },
      {
        text: "I appreciate the detailed breakdown. Could you clarify the timeline for implementation?",
        confidence: 0.8,
        tone: "inquisitive"
      }
    ];

    res.json({ suggestions });
  } catch (error) {
    console.error("Smart reply error:", error);
    res.status(500).json({ error: "Failed to generate smart replies" });
  }
});

// Create new email thread
router.post("/", async (req: any, res) => {
  try {
    const userId = req.session.userId;

    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const threadData = insertEmailThreadSchema.parse(req.body);
    
    const [created] = await db
      .insert(emailThreads)
      .values({
        ...threadData,
        userId,
      })
      .returning();

    res.status(201).json(created);
  } catch (error) {
    console.error("Create email thread error:", error);
    res.status(500).json({ error: "Failed to create email thread" });
  }
});

// Send welcome email for new user registration
router.post('/send-welcome', async (req, res) => {
  try {
    const { userEmail, userName } = req.body;
    
    if (!userEmail) {
      return res.status(400).json({ message: 'User email is required' });
    }
    
    const welcomeEmail = generateWelcomeEmail(userEmail, userName);
    
    const emailSent = await sendEmail({
      to: userEmail,
      from: 'noreply@nexsysiaconsulting.com',
      subject: welcomeEmail.subject,
      text: welcomeEmail.text,
      html: welcomeEmail.html
    });
    
    if (emailSent) {
      res.status(200).json({ message: 'Welcome email sent successfully' });
    } else {
      res.status(500).json({ message: 'Failed to send welcome email' });
    }
  } catch (error) {
    console.error('Error sending welcome email:', error);
    res.status(500).json({ message: 'Failed to send welcome email' });
  }
});

// Send password reset email
router.post('/send-password-reset', async (req, res) => {
  try {
    const { userEmail, resetLink, userName } = req.body;
    
    if (!userEmail || !resetLink) {
      return res.status(400).json({ message: 'User email and reset link are required' });
    }
    
    const resetEmail = generatePasswordResetEmail(userEmail, resetLink, userName);
    
    const emailSent = await sendEmail({
      to: userEmail,
      from: 'noreply@nexsysiaconsulting.com',
      subject: resetEmail.subject,
      text: resetEmail.text,
      html: resetEmail.html
    });
    
    if (emailSent) {
      res.status(200).json({ message: 'Password reset email sent successfully' });
    } else {
      res.status(500).json({ message: 'Failed to send password reset email' });
    }
  } catch (error) {
    console.error('Error sending password reset email:', error);
    res.status(500).json({ message: 'Failed to send password reset email' });
  }
});

export default router;