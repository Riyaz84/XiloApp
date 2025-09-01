import { Router } from "express";
import { db } from "../db";
import { meetings, clients } from "@shared/schema";
import { eq, and, desc, count, avg } from "drizzle-orm";

const router = Router();

// Get dashboard analytics
router.get("/dashboard", async (req: any, res) => {
  try {
    const userId = req.session?.userId || 'demo-user';

    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Get meeting statistics
    const [totalMeetings] = await db
      .select({ count: count() })
      .from(meetings)
      .where(eq(meetings.userId, userId));

    const [avgEngagement] = await db
      .select({ avg: avg(meetings.engagementScore) })
      .from(meetings)
      .where(
        and(
          eq(meetings.userId, userId),
          eq(meetings.status, "completed")
        )
      );

    // Get total meeting time
    const completedMeetings = await db
      .select({ duration: meetings.duration })
      .from(meetings)
      .where(
        and(
          eq(meetings.userId, userId),
          eq(meetings.status, "completed")
        )
      );

    const totalTime = completedMeetings.reduce((sum, m) => sum + (m.duration || 0), 0);

    // Get sentiment breakdown
    const sentimentStats = await db
      .select({ sentiment: meetings.sentiment })
      .from(meetings)
      .where(
        and(
          eq(meetings.userId, userId),
          eq(meetings.status, "completed")
        )
      );

    const sentimentBreakdown = {
      positive: 0,
      neutral: 0,
      negative: 0,
    };

    sentimentStats.forEach((stat) => {
      if (stat.sentiment && sentimentBreakdown.hasOwnProperty(stat.sentiment)) {
        (sentimentBreakdown as any)[stat.sentiment]++;
      }
    });

    // Convert to percentages
    const total = sentimentStats.length;
    if (total > 0) {
      Object.keys(sentimentBreakdown).forEach((key) => {
        (sentimentBreakdown as any)[key] = 
          Math.round(((sentimentBreakdown as any)[key] / total) * 100);
      });
    }

    // Mock speaking time data for demo
    const speakingTimeData = [
      { participant: "You", percentage: 60, minutes: 24 },
      { participant: "Client", percentage: 35, minutes: 14 },
      { participant: "Others", percentage: 5, minutes: 2 },
    ];

    // Get recent meeting trends
    const recentMeetings = await db
      .select({
        date: meetings.date,
        engagementScore: meetings.engagementScore,
      })
      .from(meetings)
      .where(eq(meetings.userId, userId))
      .orderBy(desc(meetings.date))
      .limit(10);

    const meetingTrends = recentMeetings.reduce((acc, meeting) => {
      const dateStr = meeting.date;
      const existing = acc.find(t => t.date === dateStr);
      
      if (existing) {
        existing.count++;
        existing.avgEngagement = Math.round(
          (existing.avgEngagement + (meeting.engagementScore || 0)) / 2
        );
      } else {
        acc.push({
          date: dateStr,
          count: 1,
          avgEngagement: meeting.engagementScore || 0,
        });
      }
      
      return acc;
    }, [] as Array<{ date: string; count: number; avgEngagement: number }>);

    const analytics = {
      totalMeetingTime: totalTime,
      averageEngagement: Math.round(Number(avgEngagement.avg) || 0),
      sentimentBreakdown,
      speakingTimeData,
      meetingTrends,
    };

    res.json(analytics);
  } catch (error) {
    console.error("Analytics error:", error);
    res.status(500).json({ error: "Failed to fetch analytics" });
  }
});

// Get analytics for specific meeting
router.get("/meeting/:meetingId", async (req: any, res) => {
  try {
    const { meetingId } = req.params;
    const userId = req.session?.userId || 'demo-user';

    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const [meeting] = await db
      .select()
      .from(meetings)
      .where(
        and(
          eq(meetings.id, meetingId),
          eq(meetings.userId, userId)
        )
      );

    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }

    // Extract speaking time data from meeting
    const speakingTimeData = meeting.speakingTime as any || {};
    const speakingArray = Object.entries(speakingTimeData).map(([speaker, time]) => ({
      participant: speaker,
      percentage: Math.round((time as number / (meeting.duration || 60)) * 100),
      minutes: Math.round((time as number) / 60),
    }));

    const analytics = {
      totalMeetingTime: meeting.duration || 0,
      averageEngagement: meeting.engagementScore || 0,
      sentimentBreakdown: {
        positive: meeting.sentiment === 'positive' ? 100 : 0,
        neutral: meeting.sentiment === 'neutral' ? 100 : 0,
        negative: meeting.sentiment === 'negative' ? 100 : 0,
      },
      speakingTimeData: speakingArray,
      meetingTrends: [],
    };

    res.json(analytics);
  } catch (error) {
    console.error("Meeting analytics error:", error);
    res.status(500).json({ error: "Failed to fetch meeting analytics" });
  }
});

export default router;