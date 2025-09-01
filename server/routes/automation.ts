import { Router } from "express";
import { z } from "zod";

const router = Router();

// Schema for automation trigger request
const triggerSchema = z.object({
  workflowId: z.string(),
  data: z.object({}).passthrough().optional()
});

// Available n8n workflow templates
const availableWorkflows = {
  "meeting-followup": {
    name: "Meeting Follow-up",
    description: "Send automated follow-up emails with meeting summaries",
    n8nTemplate: "meeting-followup-email-automation",
    enabled: true
  },
  "calendar-sync": {
    name: "Calendar Sync", 
    description: "Synchronize meetings to external calendar systems",
    n8nTemplate: "calendar-integration-sync",
    enabled: true
  },
  "client-onboarding": {
    name: "Client Onboarding",
    description: "Automated new client setup and welcome process",
    n8nTemplate: "client-onboarding-workflow",
    enabled: false // Paused
  },
  "ai-insights": {
    name: "AI Insights Generator",
    description: "Generate automated meeting insights and sentiment analysis",
    n8nTemplate: "ai-meeting-insights-generator", 
    enabled: true
  }
};

// Trigger n8n workflow
router.post("/trigger", async (req, res) => {
  try {
    const { workflowId, data } = triggerSchema.parse(req.body);
    
    const workflow = availableWorkflows[workflowId as keyof typeof availableWorkflows];
    if (!workflow) {
      return res.status(404).json({ error: "Workflow not found" });
    }
    
    if (!workflow.enabled) {
      return res.status(400).json({ error: "Workflow is disabled" });
    }
    
    // In a real implementation, this would trigger the n8n workflow
    // For now, we'll simulate the trigger with a delay
    setTimeout(() => {
      console.log(`Triggered n8n workflow: ${workflow.n8nTemplate} with data:`, data);
    }, 100);
    
    res.json({ 
      success: true, 
      workflowId,
      templateName: workflow.n8nTemplate,
      message: "Workflow triggered successfully"
    });
    
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid request data", details: error.errors });
    }
    console.error("Automation trigger error:", error);
    res.status(500).json({ error: "Failed to trigger automation" });
  }
});

// Get automation status and metrics
router.get("/status", async (req, res) => {
  try {
    // In a real implementation, this would fetch data from n8n API
    const status = {
      totalExecutions: 43,
      activeWorkflows: 3,
      pausedWorkflows: 1,
      lastExecution: new Date().toISOString(),
      health: "healthy"
    };
    
    res.json(status);
  } catch (error) {
    console.error("Automation status error:", error);
    res.status(500).json({ error: "Failed to fetch automation status" });
  }
});

// Get workflow execution history
router.get("/executions/:workflowId", async (req, res) => {
  try {
    const { workflowId } = req.params;
    
    const workflow = availableWorkflows[workflowId as keyof typeof availableWorkflows];
    if (!workflow) {
      return res.status(404).json({ error: "Workflow not found" });
    }
    
    // Mock execution history
    const executions = [
      {
        id: "exec-001",
        startedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        finishedAt: new Date(Date.now() - 2 * 60 * 60 * 1000 + 5000).toISOString(),
        status: "success",
        duration: 5000
      },
      {
        id: "exec-002", 
        startedAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
        finishedAt: new Date(Date.now() - 60 * 60 * 1000 + 3200).toISOString(),
        status: "success",
        duration: 3200
      }
    ];
    
    res.json({ workflowId, executions });
  } catch (error) {
    console.error("Automation executions error:", error);
    res.status(500).json({ error: "Failed to fetch executions" });
  }
});

export default router;