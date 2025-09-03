import { Router } from "express";
import { z } from "zod";
import { n8nManager } from "../n8n-server";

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
    
    // Execute workflow using local n8n instance
    try {
      const result = await n8nManager.executeWorkflow(workflowId, data);
      console.log(`Triggered n8n workflow: ${workflow.n8nTemplate} with data:`, data);
      
      res.json({ 
        success: true, 
        workflowId,
        templateName: workflow.n8nTemplate,
        executionId: result.executionId,
        message: "Workflow triggered successfully"
      });
    } catch (n8nError) {
      console.error("n8n execution error:", n8nError);
      const errorMessage = n8nError instanceof Error ? n8nError.message : "Unknown error";
      res.status(500).json({ error: "Failed to execute workflow", details: errorMessage });
    }
    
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
    const n8nStatus = await n8nManager.getStatus();
    
    const status = {
      totalExecutions: 43,
      activeWorkflows: Object.values(availableWorkflows).filter(w => w.enabled).length,
      pausedWorkflows: Object.values(availableWorkflows).filter(w => !w.enabled).length,
      lastExecution: new Date().toISOString(),
      health: n8nStatus.running ? "healthy" : "n8n offline",
      n8nRunning: n8nStatus.running,
      n8nUrl: n8nStatus.url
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

// Get n8n server status
router.get("/n8n/status", async (req, res) => {
  try {
    const status = await n8nManager.getStatus();
    res.json(status);
  } catch (error) {
    console.error("n8n status error:", error);
    res.status(500).json({ error: "Failed to get n8n status" });
  }
});

// Start/stop n8n server
router.post("/n8n/control", async (req, res) => {
  try {
    const { action } = req.body;
    
    if (action === "start") {
      const started = await n8nManager.startN8n();
      res.json({ success: started, action: "start" });
    } else if (action === "stop") {
      await n8nManager.stopN8n();
      res.json({ success: true, action: "stop" });
    } else {
      res.status(400).json({ error: "Invalid action. Use 'start' or 'stop'" });
    }
  } catch (error) {
    console.error("n8n control error:", error);
    res.status(500).json({ error: "Failed to control n8n server" });
  }
});

// Proxy endpoint for embedded n8n editor
router.get("/n8n/proxy", async (req, res) => {
  try {
    const n8nStatus = await n8nManager.getStatus();
    if (!n8nStatus.running) {
      return res.status(503).send('<html><body><h2>n8n Server Offline</h2><p>Please start the n8n server first.</p></body></html>');
    }
    
    // Redirect to the n8n instance running on port 5678
    res.redirect('http://localhost:5678');
  } catch (error) {
    console.error("n8n proxy error:", error);
    res.status(500).send('<html><body><h2>Error</h2><p>Failed to access n8n server</p></body></html>');
  }
});

export default router;