import express from "express";
import { Ollama } from "ollama";

const router = express.Router();

// Initialize Ollama client
const ollamaClient = new Ollama({
  host: 'http://127.0.0.1:11434' // Default Ollama host
});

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
      // Fallback to a simple response if Ollama is not available
      console.warn("Ollama not available, using fallback:", ollamaError?.message || ollamaError);
      
      const fallbackResponse = {
        role: 'assistant',
        content: "I'm here to help you with RIA MeetSync! However, the AI assistant is currently setting up. Please try again in a moment, or feel free to ask me about scheduling meetings, managing clients, or any other features of the application."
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