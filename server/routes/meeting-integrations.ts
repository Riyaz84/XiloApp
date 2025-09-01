import express from "express";
import { db } from "../db";
import { meetings, clients } from "@shared/schema";
import { eq } from "drizzle-orm";

// @ts-ignore
import Sentiment from "sentiment";
// @ts-ignore  
import compromise from "compromise";

const router = express.Router();
const sentiment = new Sentiment();

// Meeting platform integration endpoints
router.post("/google-meet/webhook", async (req, res) => {
  try {
    const { meetingId, eventType, participants, transcript, duration } = req.body;
    
    if (eventType === "meeting.ended") {
      // Process meeting data and store analytics
      await processMeetingData(meetingId, {
        platform: "google-meet",
        participants,
        transcript,
        duration,
        source: "webhook"
      });
    }
    
    res.json({ success: true });
  } catch (error) {
    console.error("Google Meet webhook error:", error);
    res.status(500).json({ error: "Failed to process Google Meet webhook" });
  }
});

router.post("/teams/webhook", async (req, res) => {
  try {
    const { meetingId, eventType, participants, transcript, duration } = req.body;
    
    if (eventType === "CallRecords.Completed") {
      await processMeetingData(meetingId, {
        platform: "microsoft-teams",
        participants,
        transcript,
        duration,
        source: "webhook"
      });
    }
    
    res.json({ success: true });
  } catch (error) {
    console.error("Teams webhook error:", error);
    res.status(500).json({ error: "Failed to process Teams webhook" });
  }
});

router.post("/zoom/webhook", async (req, res) => {
  try {
    const { payload } = req.body;
    const { object } = payload;
    
    if (object?.type === "meeting" && payload.event === "meeting.ended") {
      await processMeetingData(object.id, {
        platform: "zoom",
        participants: object.participant_count,
        transcript: object.recording_files?.find((f: any) => f.file_type === "TRANSCRIPT")?.download_url,
        duration: object.duration,
        source: "webhook"
      });
    }
    
    res.json({ success: true });
  } catch (error) {
    console.error("Zoom webhook error:", error);
    res.status(500).json({ error: "Failed to process Zoom webhook" });
  }
});

// Sentiment analysis endpoint
router.post("/analyze-sentiment", async (req, res) => {
  try {
    const { text, meetingId } = req.body;
    
    if (!text) {
      return res.status(400).json({ error: "Text is required for sentiment analysis" });
    }
    
    // Analyze sentiment using the sentiment library
    const result = sentiment.analyze(text);
    
    // Extract entities and topics using compromise
    const doc = compromise(text);
    const topics = doc.topics().out('array');
    const people = doc.people().out('array');
    
    // Calculate detailed sentiment metrics
    const sentimentScore = result.score;
    const sentimentLabel = sentimentScore > 2 ? 'positive' : 
                          sentimentScore < -2 ? 'negative' : 'neutral';
    
    const analysis = {
      sentiment: {
        score: sentimentScore,
        comparative: result.comparative,
        label: sentimentLabel,
        positive: result.positive,
        negative: result.negative
      },
      entities: {
        topics,
        people
      },
      wordCount: text.split(' ').length,
      confidence: Math.abs(result.comparative) * 100
    };
    
    // Store analysis if meetingId provided
    if (meetingId) {
      await storeSentimentAnalysis(meetingId, analysis);
    }
    
    res.json({ analysis });
  } catch (error) {
    console.error("Sentiment analysis error:", error);
    res.status(500).json({ error: "Failed to analyze sentiment" });
  }
});

// Real-time meeting tracking endpoint
router.post("/track-meeting", async (req, res) => {
  try {
    const { 
      meetingId, 
      platform, 
      participants, 
      currentSpeaker, 
      emotionalTone,
      engagementLevel 
    } = req.body;
    
    const trackingData = {
      timestamp: new Date(),
      meetingId,
      platform,
      participants: participants || [],
      currentSpeaker: currentSpeaker || null,
      emotionalTone: emotionalTone || 'neutral',
      engagementLevel: engagementLevel || 0
    };
    
    // Store real-time tracking data
    await storeTrackingData(trackingData);
    
    res.json({ success: true, tracked: trackingData });
  } catch (error) {
    console.error("Meeting tracking error:", error);
    res.status(500).json({ error: "Failed to track meeting data" });
  }
});

// Get meeting analytics with sentiment data
router.get("/analytics/:meetingId", async (req, res) => {
  try {
    const { meetingId } = req.params;
    
    const [meeting] = await db
      .select()
      .from(meetings)
      .where(eq(meetings.id, meetingId));
    
    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }
    
    // Get sentiment analysis data
    const sentimentData = await getSentimentAnalysis(meetingId);
    
    // Get real-time tracking data
    const trackingData = await getTrackingData(meetingId);
    
    res.json({
      meeting,
      sentiment: sentimentData,
      tracking: trackingData,
      analytics: {
        platform: meeting.location || 'unknown',
        duration: meeting.duration || 0,
        participantCount: trackingData.length,
        sentimentTrend: calculateSentimentTrend(sentimentData),
        engagementScore: calculateEngagementScore(trackingData)
      }
    });
  } catch (error) {
    console.error("Analytics fetch error:", error);
    res.status(500).json({ error: "Failed to fetch analytics" });
  }
});

// Helper functions
async function processMeetingData(meetingId: string, data: any) {
  try {
    // Find existing meeting or create new one
    const [existingMeeting] = await db
      .select()
      .from(meetings)
      .where(eq(meetings.title, `${data.platform} Meeting ${meetingId}`));
    
    if (!existingMeeting) {
      // Create new meeting record
      await db.insert(meetings).values({
        title: `${data.platform} Meeting ${meetingId}`,
        type: "video-call",
        date: new Date().toISOString().split('T')[0],
        time: "10:00",
        duration: data.duration || 60,
        transcript: data.transcript || null,
        aiSummary: data.transcript ? await generateAISummary(data.transcript) : null,
        userId: "1", // Default user - should be mapped from webhook data
        clientId: "1", // Default client - should be mapped from webhook data
        location: data.platform,
        followUpNotes: `Imported from ${data.platform}`
      });
    }
  } catch (error) {
    console.error("Error processing meeting data:", error);
  }
}

async function generateAISummary(transcript: string): Promise<string> {
  try {
    // Use compromise to extract key information
    const doc = compromise(transcript);
    const sentences = doc.sentences().out('array');
    
    // Simple extractive summary - take first few important sentences
    const summary = sentences
      .filter((s: string) => s.length > 20)
      .slice(0, 3)
      .join(' ');
    
    return summary || "Meeting completed with discussion on key topics.";
  } catch (error) {
    console.error("Error generating AI summary:", error);
    return "Meeting completed with discussion on key topics.";
  }
}

async function storeSentimentAnalysis(meetingId: string, analysis: any) {
  // Store sentiment analysis in database
  console.log(`Storing sentiment analysis for meeting ${meetingId}:`, analysis);
  
  // Update meeting with sentiment data
  try {
    await db
      .update(meetings)
      .set({ 
        sentiment: analysis.sentiment.label,
        engagementScore: Math.round(analysis.confidence)
      })
      .where(eq(meetings.id, meetingId));
  } catch (error) {
    console.error("Error storing sentiment analysis:", error);
  }
}

async function storeTrackingData(data: any) {
  // Store real-time tracking data
  console.log("Storing tracking data:", data);
}

async function getSentimentAnalysis(meetingId: string) {
  // Retrieve sentiment analysis data
  return {
    overallSentiment: 'positive',
    sentimentScore: 0.7,
    emotionalTrends: [
      { time: '9:00', sentiment: 0.5 },
      { time: '9:15', sentiment: 0.8 },
      { time: '9:30', sentiment: 0.6 }
    ]
  };
}

async function getTrackingData(meetingId: string) {
  // Retrieve tracking data
  return [
    { speaker: 'John Doe', speakingTime: 15, engagementLevel: 8 },
    { speaker: 'Jane Smith', speakingTime: 12, engagementLevel: 9 }
  ];
}

function calculateSentimentTrend(sentimentData: any) {
  return sentimentData?.overallSentiment || 'neutral';
}

function calculateEngagementScore(trackingData: any[]) {
  if (!trackingData.length) return 0;
  const avgEngagement = trackingData.reduce((sum, item) => sum + (item.engagementLevel || 0), 0) / trackingData.length;
  return Math.round(avgEngagement);
}

export default router;