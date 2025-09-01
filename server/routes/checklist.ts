import { Router } from "express";
import { storage } from "../storage.js";
import { insertMeetingChecklistSchema } from "@shared/schema";
import { z } from "zod";

const router = Router();

// Get checklists for a specific meeting
router.get("/meeting/:meetingId", async (req: any, res) => {
  try {
    const { meetingId } = req.params;
    const checklists = await storage.getMeetingChecklists(meetingId);
    res.json(checklists);
  } catch (error) {
    console.error("Error fetching checklists:", error);
    res.status(500).json({ message: "Failed to fetch checklists" });
  }
});

// Create a new checklist for a meeting
router.post("/", async (req: any, res) => {
  try {
    const checklistData = insertMeetingChecklistSchema.parse(req.body);
    const checklist = await storage.createMeetingChecklist(checklistData);
    res.status(201).json(checklist);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid checklist data", errors: error.errors });
    }
    console.error("Error creating checklist:", error);
    res.status(500).json({ message: "Failed to create checklist" });
  }
});

// Update checklist item completion
router.patch("/:id/item/:itemIndex", async (req: any, res) => {
  try {
    const { id, itemIndex } = req.params;
    const { completed } = req.body;
    
    const checklist = await storage.updateChecklistItem(id, parseInt(itemIndex), completed);
    res.json(checklist);
  } catch (error) {
    console.error("Error updating checklist item:", error);
    res.status(500).json({ message: "Failed to update checklist item" });
  }
});

// Get AI-generated checklist for meeting
router.post("/generate/:meetingId", async (req: any, res) => {
  try {
    const { meetingId } = req.params;
    const { meetingType, clientInfo, duration } = req.body;
    
    // Get the meeting to extract userId
    const meeting = await storage.getMeeting(meetingId);
    if (!meeting) {
      return res.status(404).json({ message: "Meeting not found" });
    }
    
    const checklist = await storage.generateMeetingChecklist(meetingId, {
      meetingType,
      clientInfo,
      duration,
      userId: meeting.userId || 'default-user'
    });
    
    res.json(checklist);
  } catch (error) {
    console.error("Error generating checklist:", error);
    res.status(500).json({ message: "Failed to generate checklist" });
  }
});

// Get checklist templates
router.get("/templates", async (req: any, res) => {
  try {
    const templates = await storage.getChecklistTemplates();
    res.json(templates);
  } catch (error) {
    console.error("Error fetching templates:", error);
    res.status(500).json({ message: "Failed to fetch templates" });
  }
});

export default router;