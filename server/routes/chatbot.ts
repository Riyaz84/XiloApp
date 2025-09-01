import express from "express";
import { Ollama } from "ollama";
import { storage } from "../storage";
import fs from "fs/promises";
import path from "path";

const router = express.Router();

// Initialize Ollama client
const ollamaClient = new Ollama({
  host: 'http://127.0.0.1:11434' // Default Ollama host
});

// Generate contextual system prompts based on current page/section
function getContextualPrompt(context?: { section?: string; documentId?: string; data?: any }): string {
  const basePrompt = 'You are a helpful assistant for RIA MeetSync, an enterprise client meeting management application.';
  
  if (!context?.section) {
    return `${basePrompt} Help users with questions about scheduling meetings, managing clients, and using the application features. Be professional, concise, and helpful.`;
  }
  
  switch (context.section) {
    case 'dashboard':
      return `${basePrompt} You are currently helping the user with their dashboard. Provide insights about their meetings overview, recent activities, upcoming schedules, and key metrics. Help them understand their meeting statistics, client interactions, and productivity insights. Be concise and actionable.`;
      
    case 'meetings':
      return `${basePrompt} You are currently helping the user in the Meetings section. Assist with scheduling new meetings, managing existing ones, understanding meeting statuses, and optimizing their meeting workflow. Help with meeting preparation, follow-ups, and organization strategies.`;
      
    case 'clients':
      return `${basePrompt} You are currently helping the user in the Clients section. Assist with client management, contact organization, relationship building strategies, and client communication best practices. Help them understand client data, interaction history, and growth opportunities.`;
      
    case 'calendar':
      return `${basePrompt} You are currently helping the user with their calendar. Assist with scheduling optimization, time management, calendar integration, and availability planning. Help them organize their time effectively and avoid scheduling conflicts.`;
      
    case 'timer':
      return `${basePrompt} You are currently helping the user with the Timer section. Assist with time tracking for meetings, productivity measurement, session management, and time optimization strategies. Help them understand time analytics and improve meeting efficiency.`;
      
    case 'documents':
      return `${basePrompt} You are currently helping the user in the Documents section. Assist with document management, organization, sharing strategies, and file optimization. Help them understand document workflows, version control, and collaborative editing. If they ask about specific document content, offer to analyze and summarize documents for them.`;
      
    case 'automation':
      return `${basePrompt} You are currently helping the user with Automation features. Assist with workflow automation, process optimization, task scheduling, and efficiency improvements. Help them set up automated processes for meetings, client follow-ups, and administrative tasks.`;
      
    case 'settings':
      return `${basePrompt} You are currently helping the user with application Settings. Assist with configuration options, preference customization, integration setup, and account management. Help them optimize their RIA MeetSync experience according to their specific needs.`;
      
    default:
      return `${basePrompt} Help users with questions about scheduling meetings, managing clients, and using the application features. Be professional, concise, and helpful.`;
  }
}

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
    const { message, history = [], context } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: "Message is required" });
    }

    // Generate contextual system prompt based on current page/section
    const systemPrompt = getContextualPrompt(context);
    
    // Prepare messages for LLaMA
    const messages = [
      {
        role: 'system',
        content: systemPrompt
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

// Document analysis endpoint
router.post("/analyze-document", async (req, res) => {
  try {
    const { documentId, action = 'summarize' } = req.body;

    if (!documentId) {
      return res.status(400).json({ error: "Document ID is required" });
    }

    // Get document from database
    const document = await storage.getDocument(documentId);
    if (!document) {
      return res.status(404).json({ error: "Document not found" });
    }

    // For now, we'll provide a contextual response based on document type
    // In a full implementation, you could use OCR for images, PDF parsing for PDFs, etc.
    let analysisPrompt = '';
    let documentContent = `Document: ${document.name}\nType: ${document.type}\nSize: ${document.size} bytes`;

    if (document.description) {
      documentContent += `\nDescription: ${document.description}`;
    }

    switch (action) {
      case 'summarize':
        analysisPrompt = `Please provide a comprehensive summary of this document based on its metadata. Document details: ${documentContent}. If this is a business document, focus on key points, purpose, and relevance to client meetings or business operations.`;
        break;
      case 'extract-key-points':
        analysisPrompt = `Please extract key points and important information from this document. Document details: ${documentContent}. Focus on actionable items, important dates, contact information, or business-relevant details.`;
        break;
      case 'meeting-prep':
        analysisPrompt = `How can this document be used for meeting preparation? Document details: ${documentContent}. Provide suggestions on how to incorporate this document into client meetings or business discussions.`;
        break;
      default:
        analysisPrompt = `Please analyze this document and provide insights. Document details: ${documentContent}`;
    }

    try {
      // Try to use LLaMA model for document analysis
      const response = await ollamaClient.chat({
        model: 'llama3.2',
        messages: [
          {
            role: 'system',
            content: 'You are a document analysis assistant for RIA MeetSync. Analyze documents and provide helpful insights, summaries, and suggestions for business meetings and client management. Be professional and focus on actionable insights.'
          },
          { role: 'user', content: analysisPrompt }
        ],
        stream: false,
        options: {
          temperature: 0.5, // Lower temperature for more focused analysis
          top_p: 0.9,
        }
      });

      res.json({
        document: {
          id: document.id,
          name: document.name,
          type: document.type
        },
        analysis: response.message.content,
        action: action
      });

    } catch (ollamaError: any) {
      // Fallback analysis when Ollama is not available
      console.warn("Ollama not available for document analysis, using fallback:", ollamaError?.message || ollamaError);
      
      let fallbackAnalysis = '';
      
      switch (action) {
        case 'summarize':
          fallbackAnalysis = `This is a ${document.type} file named "${document.name}" (${Math.round(document.size / 1024)}KB). Based on the file type and name, this document likely contains important information relevant to your business operations. To get a detailed summary, please ensure the AI assistant is properly configured, or review the document manually for key insights.`;
          break;
        case 'extract-key-points':
          fallbackAnalysis = `Key points for "${document.name}":\n• Document type: ${document.type}\n• File size: ${Math.round(document.size / 1024)}KB\n• Upload date: ${document.createdAt ? new Date(document.createdAt).toLocaleDateString() : 'Unknown'}\n\nFor detailed content analysis, please review the document directly or ensure the AI assistant is available.`;
          break;
        case 'meeting-prep':
          fallbackAnalysis = `This ${document.type} file "${document.name}" can be used in meeting preparation by:\n• Sharing relevant sections with meeting participants\n• Using it as reference material during discussions\n• Incorporating key points into your meeting agenda\n• Following up on action items mentioned in the document\n\nReview the document content to extract specific talking points for your meetings.`;
          break;
        default:
          fallbackAnalysis = `Document "${document.name}" is a ${document.type} file of ${Math.round(document.size / 1024)}KB. Please review the document directly for detailed insights, or ensure the AI assistant is properly configured for automated analysis.`;
      }

      res.json({
        document: {
          id: document.id,
          name: document.name,
          type: document.type
        },
        analysis: fallbackAnalysis,
        action: action,
        fallback: true
      });
    }

  } catch (error: any) {
    console.error("Document analysis error:", error);
    res.status(500).json({ error: "Failed to analyze document" });
  }
});

export default router;