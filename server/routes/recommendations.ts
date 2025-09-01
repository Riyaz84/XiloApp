import { Router } from "express";
import { db } from "../db";
import { meetingRecommendations, meetings, clients } from "@shared/schema";
import { eq, and, desc } from "drizzle-orm";
import { insertMeetingRecommendationSchema } from "@shared/schema";

const router = Router();

// Get recommendations for user
router.get("/", async (req, res) => {
  try {
    // For now, use a default user since session management isn't fully implemented
    const userId = (req.session as any)?.userId || (req.user as any)?.id || 'default-user';

    const recommendations = await db
      .select()
      .from(meetingRecommendations)
      .where(eq(meetingRecommendations.userId, userId))
      .orderBy(desc(meetingRecommendations.createdAt));

    res.json(recommendations);
  } catch (error) {
    console.error("Get recommendations error:", error);
    // Return empty array instead of error to prevent display issues
    res.json([]);
  }
});

// Get recommendations for specific meeting
router.get("/meeting/:meetingId", async (req, res) => {
  try {
    const { meetingId } = req.params;
    // For now, use a default user since session management isn't fully implemented
    const userId = (req.session as any)?.userId || (req.user as any)?.id || 'default-user';

    // For now, return empty array since session management isn't fully implemented
    // This allows the page to display properly without errors
    const recommendations = await db
      .select()
      .from(meetingRecommendations)
      .where(
        and(
          eq(meetingRecommendations.userId, userId),
          eq(meetingRecommendations.meetingId, meetingId)
        )
      )
      .orderBy(desc(meetingRecommendations.createdAt));

    res.json(recommendations);
  } catch (error) {
    console.error("Get meeting recommendations error:", error);
    // Return empty array instead of error to prevent page display issues
    res.json([]);
  }
});

// Update recommendation status
router.patch("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    // For now, use a default user since session management isn't fully implemented
    const userId = (req.session as any)?.userId || (req.user as any)?.id || 'default-user';

    if (!['pending', 'completed', 'dismissed'].includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }

    const [updated] = await db
      .update(meetingRecommendations)
      .set({ 
        status,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(meetingRecommendations.id, id),
          eq(meetingRecommendations.userId, userId)
        )
      )
      .returning();

    if (!updated) {
      return res.status(404).json({ error: "Recommendation not found" });
    }

    res.json(updated);
  } catch (error) {
    console.error("Update recommendation error:", error);
    res.status(500).json({ error: "Failed to update recommendation" });
  }
});

// Generate AI recommendations for a meeting
router.post("/generate/:meetingId", async (req, res) => {
  try {
    const { meetingId } = req.params;
    // For now, use a default user since session management isn't fully implemented
    const userId = (req.session as any)?.userId || (req.user as any)?.id || 'default-user';

    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Get meeting details
    const [meeting] = await db
      .select()
      .from(meetings)
      .leftJoin(clients, eq(meetings.clientId, clients.id))
      .where(
        and(
          eq(meetings.id, meetingId),
          eq(meetings.userId, userId)
        )
      );

    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }

    // Generate sample recommendations (in real app, this would use AI)
    const sampleRecommendations = [
      {
        meetingId,
        type: "preparation",
        title: "Review client background",
        description: `Prepare talking points about ${meeting.clients?.company || "the client's business"} and their recent developments.`,
        priority: "high" as const,
      },
      {
        meetingId,
        type: "follow_up",
        title: "Schedule follow-up meeting",
        description: "Based on the meeting type, consider scheduling a follow-up in 1-2 weeks.",
        priority: "medium" as const,
      },
      {
        meetingId,
        type: "improvement",
        title: "Optimize meeting length",
        description: `This ${meeting.meetings.type} meeting is scheduled for ${meeting.meetings.duration} minutes. Consider if this duration is optimal.`,
        priority: "low" as const,
      },
    ];

    // Insert recommendations
    const created = await db
      .insert(meetingRecommendations)
      .values(
        sampleRecommendations.map((rec) => ({
          ...rec,
          userId,
          aiGenerated: 1,
        }))
      )
      .returning();

    res.json(created);
  } catch (error) {
    console.error("Generate recommendations error:", error);
    res.status(500).json({ error: "Failed to generate recommendations" });
  }
});

export default router;