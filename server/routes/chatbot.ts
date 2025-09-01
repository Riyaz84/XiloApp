import express from "express";
import { Ollama } from "ollama";

const router = express.Router();

// Initialize Ollama client
const ollamaClient = new Ollama({
  host: 'http://127.0.0.1:11434' // Default Ollama host
});

// Intelligent fallback for meeting description generation
function generateMeetingDescriptionFallback(prompt: string): string {
  try {
    // Extract meeting details from the prompt
    const titleMatch = prompt.match(/Meeting Title: ([^-\n]+)/);
    const typeMatch = prompt.match(/Meeting Type: ([^-\n]+)/);
    const clientMatch = prompt.match(/Client: ([^-\n]+)/);
    const locationMatch = prompt.match(/Location\/Platform: ([^-\n]+)/);
    const durationMatch = prompt.match(/Duration: ([^-\n]+)/);
    
    const title = titleMatch?.[1]?.trim() || 'Meeting';
    const type = typeMatch?.[1]?.trim() || 'Discussion';
    const client = clientMatch?.[1]?.trim() || 'Client';
    const location = locationMatch?.[1]?.trim() || 'TBD';
    const duration = durationMatch?.[1]?.trim() || '60 minutes';
    
    // Generate contextual description based on meeting type and details
    let description = '';
    
    if (type.toLowerCase().includes('discovery') || type.toLowerCase().includes('initial')) {
      description = `Initial ${type.toLowerCase()} session with ${client} to understand their requirements, discuss project scope, and establish key objectives. We'll explore their current challenges, define success metrics, and outline next steps for our collaboration.`;
    } else if (type.toLowerCase().includes('demo') || type.toLowerCase().includes('presentation')) {
      description = `${type} session with ${client} to showcase our solutions and capabilities. We'll demonstrate key features, address specific use cases relevant to their business, and gather feedback to tailor our approach to their needs.`;
    } else if (type.toLowerCase().includes('follow-up') || type.toLowerCase().includes('review')) {
      description = `${type} meeting with ${client} to review progress, discuss deliverables, and address any questions or concerns. We'll align on next steps and ensure project milestones are on track.`;
    } else if (type.toLowerCase().includes('planning') || type.toLowerCase().includes('strategy')) {
      description = `Strategic ${type.toLowerCase()} session with ${client} to develop actionable plans and define project roadmap. We'll collaborate on strategic decisions, timeline planning, and resource allocation.`;
    } else if (type.toLowerCase().includes('training') || type.toLowerCase().includes('onboarding')) {
      description = `${type} session with ${client} to ensure smooth adoption of our solutions. We'll provide hands-on guidance, best practices, and support to maximize their success with our platform.`;
    } else {
      description = `Professional ${type.toLowerCase()} with ${client} to discuss project requirements and strategic objectives. We'll collaborate on key initiatives, address important topics, and establish clear action items for continued progress.`;
    }
    
    // Add location context if specified
    if (location !== 'TBD' && location !== 'Not specified') {
      if (location.toLowerCase().includes('zoom') || location.toLowerCase().includes('teams') || location.toLowerCase().includes('meet')) {
        description += ` This virtual meeting will be conducted via ${location} for optimal collaboration.`;
      } else {
        description += ` Meeting scheduled for ${location}.`;
      }
    }
    
    return description;
    
  } catch (error) {
    // If parsing fails, return a generic professional description
    return "Professional meeting to discuss project requirements, strategic objectives, and collaborative opportunities. We'll align on key priorities, address important topics, and establish clear next steps for continued progress.";
  }
}

// Chat endpoint
router.post("/chat", async (req, res) => {
  try {
    const { message, history = [] } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: "Message is required" });
    }

    // Prepare messages for LLaMA
    const messages = [
      {
        role: 'system',
        content: 'You are a helpful assistant for RIA MeetSync, an enterprise client meeting management application. Help users with questions about scheduling meetings, managing clients, and using the application features. Be professional, concise, and helpful.'
      },
      ...history,
      { role: 'user', content: message }
    ];

    try {
      // Try to use LLaMA model
      const response = await ollamaClient.chat({
        model: 'llama3.2', // You can change this to any available model
        messages: messages,
        stream: false,
        options: {
          temperature: 0.7,
          top_p: 0.9,
        }
      });

      const assistantMessage = {
        role: 'assistant',
        content: response.message.content
      };

      res.json({
        reply: response.message.content,
        history: [...messages.slice(1), assistantMessage] // Remove system message from history
      });

    } catch (ollamaError: any) {
      // Fallback to intelligent response generation if Ollama is not available
      console.warn("Ollama not available, using fallback:", ollamaError?.message || ollamaError);
      
      let fallbackContent = "I'm here to help you with RIA MeetSync! However, the AI assistant is currently setting up. Please try again in a moment, or feel free to ask me about scheduling meetings, managing clients, or any other features of the application.";
      
      // Check if this is a meeting description generation request
      if (message.toLowerCase().includes('generate a professional meeting description') || 
          message.toLowerCase().includes('meeting details:')) {
        fallbackContent = generateMeetingDescriptionFallback(message);
      }
      
      const fallbackResponse = {
        role: 'assistant',
        content: fallbackContent
      };

      res.json({
        reply: fallbackResponse.content,
        history: [...messages.slice(1), fallbackResponse]
      });
    }

  } catch (error: any) {
    console.error("Chat error:", error);
    res.status(500).json({ error: "Failed to process chat message" });
  }
});

// Get available models
router.get("/models", async (req, res) => {
  try {
    const models = await ollamaClient.list();
    res.json({ models: models.models });
  } catch (error: any) {
    console.warn("Could not fetch Ollama models:", error?.message || error);
    res.json({ models: [], error: "Ollama not available" });
  }
});

export default router;