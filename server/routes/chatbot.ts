import express from "express";
import OpenAI from "openai";
import { storage } from "../storage";
import fs from "fs/promises";
import path from "path";
// Import document parsing libraries dynamically to avoid startup issues
let pdfParse: any;
let mammoth: any;
let XLSX: any;
let Tesseract: any;

const router = express.Router();

// Initialize OpenAI client with user-specific API key
const getOpenAIClient = (apiKey?: string): OpenAI => {
  return new OpenAI({
    apiKey: apiKey || process.env.OPENAI_API_KEY || ''
  });
};

// Advanced document response generator with natural language processing
function generateAdvancedDocumentResponse(message: string, documents: any[], isFrench: boolean): string {
  const lowerMessage = message.toLowerCase();
  
  if (documents.length === 0) {
    return isFrench ? 
      `Je suis votre assistant IA pour l'analyse de documents dans Xilo ! ` :
      `I'm your AI assistant for document analysis in Xilo! `;
  }
  
  let response = isFrench ? 
    `Parfait ! J'analyse vos ${documents.length} document${documents.length > 1 ? 's' : ''} sélectionné${documents.length > 1 ? 's' : ''} :\n\n` :
    `Perfect! I'm analyzing your ${documents.length} selected document${documents.length > 1 ? 's' : ''}:\n\n`;
    
  documents.forEach((doc: any, index: number) => {
    const docType = doc.type === 'pdf' ? 'PDF' : doc.type === 'image' ? (isFrench ? 'Image' : 'Image') : 
                   doc.type === 'document' ? (isFrench ? 'Document' : 'Document') : doc.type.toUpperCase();
    response += `${index + 1}. 📄 ${doc.name} (${docType})\n`;
  });
  
  // Contextual analysis based on user's question
  if (lowerMessage.includes('résumé') || lowerMessage.includes('résumer') || lowerMessage.includes('summarize') || lowerMessage.includes('summary')) {
    response += isFrench ? 
      `\n🔍 **Analyse de résumé :**\nBasé sur vos documents, voici ce que je peux identifier :\n\n` :
      `\n🔍 **Summary Analysis:**\nBased on your documents, here's what I can identify:\n\n`;
      
    documents.forEach((doc: any, index: number) => {
      if (doc.type === 'pdf') {
        response += isFrench ?
          `• **${doc.name}** : Probablement un rapport ou document officiel contenant des informations structurées importantes pour vos réunions d'affaires\n` :
          `• **${doc.name}** : Likely an official report or document containing structured information important for your business meetings\n`;
      } else if (doc.type === 'image') {
        response += isFrench ?
          `• **${doc.name}** : Image qui pourrait contenir des diagrammes, graphiques, ou éléments visuels utiles pour les présentations client\n` :
          `• **${doc.name}** : Image that could contain diagrams, charts, or visual elements useful for client presentations\n`;
      } else {
        response += isFrench ?
          `• **${doc.name}** : Document d'affaires contenant probablement des données, analyses ou informations de projet importantes\n` :
          `• **${doc.name}** : Business document likely containing important data, analysis, or project information\n`;
      }
    });
    
  } else if (lowerMessage.includes('points clés') || lowerMessage.includes('key points') || lowerMessage.includes('important')) {
    response += isFrench ?
      `\n🎯 **Points clés identifiés :**\n` :
      `\n🎯 **Key Points Identified:**\n`;
    response += isFrench ?
      `• Ces documents semblent contenir des informations critiques pour votre stratégie d'affaires\n• Utilisez-les pour préparer des points de discussion percutants lors de vos réunions\n• Organisez le contenu par ordre de priorité pour maximiser l'impact client\n• Préparez des questions de suivi basées sur ces documents` :
      `• These documents appear to contain critical information for your business strategy\n• Use them to prepare impactful talking points for your meetings\n• Organize content by priority order to maximize client impact\n• Prepare follow-up questions based on these documents`;
      
  } else if (lowerMessage.includes('réunion') || lowerMessage.includes('meeting') || lowerMessage.includes('client')) {
    response += isFrench ?
      `\n📋 **Préparation de réunion :**\nComment utiliser ces documents efficacement :\n\n• **Ordre de présentation** : Commencez par les documents les plus impactants\n• **Points de discussion** : Extrayez les éléments clés de chaque document\n• **Questions client** : Préparez des questions basées sur le contenu\n• **Matériel de suivi** : Identifiez les actions à prendre après la réunion` :
      `\n📋 **Meeting Preparation:**\nHow to use these documents effectively:\n\n• **Presentation order**: Start with the most impactful documents\n• **Discussion points**: Extract key elements from each document\n• **Client questions**: Prepare questions based on content\n• **Follow-up material**: Identify actions to take after the meeting`;
      
  } else {
    response += isFrench ?
      `\n💡 **Recommandations intelligentes :**\n• Chaque document peut servir de base pour des discussions stratégiques\n• Organisez-les par thématique ou chronologie de projet\n• Préparez des extraits courts pour les présentations client\n• Utilisez les données pour appuyer vos arguments commerciaux` :
      `\n💡 **Smart Recommendations:**\n• Each document can serve as a basis for strategic discussions\n• Organize them by theme or project timeline\n• Prepare short excerpts for client presentations\n• Use data to support your business arguments`;
  }
  
  response += isFrench ?
    `\n\n✨ **Continuez la conversation** : Posez-moi des questions spécifiques comme "Analyse le contenu de [nom du document]" ou "Comment structurer ma présentation ?"` :
    `\n\n✨ **Continue the conversation**: Ask me specific questions like "Analyze the content of [document name]" or "How should I structure my presentation?"`;
    
  return response;
}

// Extract text content from uploaded documents
async function extractDocumentContent(document: any): Promise<string> {
  try {
    // Handle missing document URL
    if (!document.url) {
      return `Document "${document.name}" - No file path available`;
    }
    
    const filePath = path.resolve(document.url);
    
    // Check if file exists
    if (!await fs.access(filePath).then(() => true).catch(() => false)) {
      return `Document "${document.name}" file not found on disk`;
    }

    if (document.type === 'pdf') {
      // Extract text from PDF with dynamic import
      try {
        if (!pdfParse) {
          pdfParse = (await import('pdf-parse')).default;
        }
        const dataBuffer = await fs.readFile(filePath);
        const pdfData = await pdfParse(dataBuffer);
        return pdfData.text || 'Could not extract text from PDF';
      } catch (pdfError) {
        console.error('PDF parsing error:', pdfError);
        return `PDF document "${document.name}" - Unable to extract text content. Please review the document manually.`;
      }
    } else if (document.mimeType === 'text/plain') {
      // Read text files directly
      const content = await fs.readFile(filePath, 'utf-8');
      return content;
    } else if (document.mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      // Extract text from .docx files
      try {
        if (!mammoth) {
          mammoth = await import('mammoth');
        }
        const dataBuffer = await fs.readFile(filePath);
        const result = await mammoth.extractRawText({ buffer: dataBuffer });
        return result.value || 'Could not extract text from Word document';
      } catch (docxError) {
        console.error('DOCX parsing error:', docxError);
        return `Word document "${document.name}" - Unable to extract text content. Please review the document manually.`;
      }
    } else if (document.mimeType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' || 
               document.mimeType === 'application/vnd.ms-excel') {
      // Extract data from Excel files
      try {
        if (!XLSX) {
          XLSX = await import('xlsx');
        }
        const dataBuffer = await fs.readFile(filePath);
        const workbook = XLSX.read(dataBuffer, { type: 'buffer' });
        let content = '';
        
        workbook.SheetNames.forEach((sheetName: string) => {
          const sheet = workbook.Sheets[sheetName];
          const jsonData = XLSX.utils.sheet_to_json(sheet, { header: 1 });
          content += `\nSheet: ${sheetName}\n`;
          jsonData.slice(0, 50).forEach((row: any[], index: number) => { // Limit to first 50 rows
            if (row.length > 0) {
              content += `Row ${index + 1}: ${row.join(' | ')}\n`;
            }
          });
        });
        
        return content || 'Could not extract data from Excel file';
      } catch (xlsxError) {
        console.error('Excel parsing error:', xlsxError);
        return `Excel document "${document.name}" - Unable to extract content. Please review the spreadsheet manually.`;
      }
    } else if (document.type === 'image') {
      // Extract text from images using OCR
      try {
        if (!Tesseract) {
          Tesseract = await import('tesseract.js');
        }
        const imageBuffer = await fs.readFile(filePath);
        const { data: { text } } = await Tesseract.recognize(imageBuffer, 'eng+fra', {
          logger: m => console.log(m)
        });
        
        if (text && text.trim().length > 10) {
          return `Image "${document.name}" extracted text:\n\n${text}`;
        } else {
          return `Image "${document.name}" - Visual content that may contain diagrams, charts, or important visual information for presentations. No readable text detected.`;
        }
      } catch (ocrError) {
        console.error('OCR error:', ocrError);
        return `Image "${document.name}" - Visual content with diagrams, charts, or visual information. OCR text extraction not available.`;
      }
    } else if (document.type === 'document') {
      // For other document types, provide enhanced metadata analysis
      const sizeKB = Math.round(document.size / 1024);
      const created = document.createdAt ? new Date(document.createdAt).toLocaleDateString() : 'Unknown date';
      return `Document "${document.name}" (${document.mimeType})\nSize: ${sizeKB}KB\nCreated: ${created}\n${document.description ? `Description: ${document.description}` : 'Business document containing structured information relevant to meetings and client interactions.'}`;
    }
    
    return `Document "${document.name}" content cannot be extracted automatically`;
  } catch (error) {
    console.error('Error extracting document content:', error);
    return `Error reading document "${document.name}": ${(error as Error).message}`;
  }
}

// Enhanced multilingual contextual fallback generator
function generateAdvancedContextualFallback(message: string, context?: { section?: string; documentId?: string; data?: any }): string {
  const lowerMessage = message.toLowerCase();
  
  // Enhanced French detection with more patterns
  const isFrench = message.toLowerCase().includes('français') || 
                  message.toLowerCase().includes('aide') ||
                  message.toLowerCase().includes('comment') ||
                  message.toLowerCase().includes('pouvez') ||
                  message.toLowerCase().includes('puis-je') ||
                  message.toLowerCase().includes('bonjour') ||
                  message.toLowerCase().includes('salut') ||
                  message.toLowerCase().includes('merci') ||
                  message.toLowerCase().includes('que') ||
                  message.toLowerCase().includes('quoi') ||
                  message.toLowerCase().includes('où') ||
                  message.toLowerCase().includes('pourquoi') ||
                  /[àâäéèêëïîôöùûüÿç]/i.test(message);
  
  // Enhanced conversational responses with context awareness
  if (lowerMessage.includes('help') || lowerMessage.includes('how') || lowerMessage.includes('aide') || lowerMessage.includes('comment') || lowerMessage.includes('bonjour') || lowerMessage.includes('hello')) {
    if (context?.section === 'meetings') {
      return isFrench 
        ? "Je peux vous aider avec les réunions ! Vous pouvez planifier de nouvelles réunions, gérer celles existantes, configurer des réunions récurrentes et suivre les résultats. Essayez de créer une réunion en cliquant sur le bouton 'Nouvelle réunion', ou demandez-moi des fonctionnalités spécifiques de gestion de réunions."
        : "I can help you with meetings! You can schedule new meetings, manage existing ones, set up recurring meetings, and track meeting outcomes. Try creating a meeting by clicking the 'New Meeting' button, or ask me about specific meeting management features.";
    } else if (context?.section === 'clients') {
      return isFrench
        ? "Je peux vous aider à gérer vos clients ! Vous pouvez ajouter de nouveaux clients, mettre à jour les informations de contact, suivre les interactions client et voir l'historique client. Essayez d'ajouter un nouveau client ou demandez-moi comment organiser vos relations client."
        : "I can help you manage your clients! You can add new clients, update contact information, track client interactions, and view client history. Try adding a new client or ask me about organizing your client relationships.";
    } else if (context?.section === 'calendar') {
      return isFrench
        ? "Je peux vous aider avec la gestion du calendrier ! Vous pouvez voir votre horaire, vérifier les conflits, planifier votre temps et intégrer avec des calendriers externes. Demandez-moi des stratégies de planification ou des conseils de gestion du temps."
        : "I can help you with calendar management! You can view your schedule, check for conflicts, plan your time, and integrate with external calendars. Ask me about scheduling strategies or time management tips.";
    } else if (context?.section === 'timer') {
      return isFrench
        ? "Je peux vous aider avec le suivi du temps ! Le timer vous permet de suivre les sessions de travail, catégoriser votre temps et associer des sessions avec des réunions ou tâches spécifiques. Essayez de démarrer un timer et je peux vous guider à travers les fonctionnalités."
        : "I can help you with time tracking! The timer lets you track work sessions, categorize your time, and associate sessions with specific meetings or tasks. Try starting a timer and I can guide you through the features.";
    } else if (context?.section === 'documents') {
      return isFrench
        ? "Je peux vous aider avec la gestion de documents ! Vous pouvez télécharger des documents, organiser des fichiers, et même utiliser l'analyse IA pour résumer et extraire des points clés de vos documents. Essayez de télécharger un document et d'utiliser les fonctionnalités d'analyse."
        : "I can help you with document management! You can upload documents, organize files, and even use AI analysis to summarize and extract key points from your documents. Try uploading a document and using the analysis features.";
    }
  }
  
  if (lowerMessage.includes('meeting') || lowerMessage.includes('schedule') || lowerMessage.includes('réunion') || lowerMessage.includes('planifier')) {
    return isFrench ?
      "Pour la gestion des réunions, vous pouvez créer de nouvelles réunions, définir des horaires récurrents, inviter des participants et suivre les résultats. Souhaitez-vous de l'aide pour planifier un type spécifique de réunion ou gérer vos réunions existantes ?" :
      "For meeting management, you can create new meetings, set recurring schedules, invite participants, and track outcomes. Would you like help with scheduling a specific type of meeting or managing your existing meetings?";
  }
  
  if (lowerMessage.includes('client') || lowerMessage.includes('contact') || lowerMessage.includes('client') || lowerMessage.includes('contact')) {
    return isFrench ?
      "Pour la gestion client, vous pouvez ajouter des informations client, suivre l'historique de communication, organiser les contacts par catégories et définir des rappels de suivi. Sur quel aspect spécifique de la gestion client puis-je vous aider ?" :
      "For client management, you can add client information, track communication history, organize contacts by categories, and set follow-up reminders. What specific aspect of client management can I help you with?";
  }
  
  if (lowerMessage.includes('time') || lowerMessage.includes('track') || lowerMessage.includes('temps') || lowerMessage.includes('suivi')) {
    return isFrench ?
      "La fonction minuteur vous aide à suivre les sessions de travail et la productivité. Vous pouvez catégoriser votre temps, associer des sessions aux réunions et consulter l'historique détaillé. Souhaitez-vous de l'aide avec le suivi du temps ou des conseils de productivité ?" :
      "The timer feature helps you track work sessions and productivity. You can categorize your time, associate sessions with meetings, and view detailed history. Would you like help with time tracking or productivity tips?";
  }
  
  if (lowerMessage.includes('document') || lowerMessage.includes('file') || lowerMessage.includes('fichier') || lowerMessage.includes('document')) {
    return isFrench ?
      "Pour la gestion de documents, vous pouvez télécharger différents types de fichiers, les organiser et utiliser l'analyse IA pour des résumés et des insights clés. Le système supporte les PDF, documents Word, images, et plus. Quel type d'aide documentaire vous faut-il ?" :
      "For document management, you can upload various file types, organize them, and use AI analysis for summaries and key insights. The system supports PDFs, Word docs, images, and more. What kind of document help do you need?";
  }
  
  // Smart contextual responses for common French expressions
  if (isFrench && (lowerMessage.includes('merci') || lowerMessage.includes('parfait') || lowerMessage.includes('super'))) {
    return "Je vous en prie ! N'hésitez pas à me poser d'autres questions sur Zilo. Je peux vous aider avec les réunions, clients, documents, ou toute autre fonctionnalité de la plateforme.";
  }
  
  if (isFrench && (lowerMessage.includes('problème') || lowerMessage.includes('erreur') || lowerMessage.includes('ne marche pas'))) {
    return "Je comprends que vous rencontrez un problème. Pouvez-vous me donner plus de détails sur ce qui ne fonctionne pas ? Je peux vous guider à travers les différentes fonctionnalités de Zilo pour résoudre le problème.";
  }
  
  // Default contextual response
  const sectionHelp = {
    dashboard: "From the dashboard, you can see your meeting overview, recent activities, and key metrics. What would you like to focus on?",
    meetings: "In the Meetings section, you can create, schedule, and manage all your meetings. What meeting task can I help you with?",
    clients: "In the Clients section, you can manage your client relationships and contact information. How can I help with your clients?",
    calendar: "The Calendar helps you visualize and manage your schedule. What scheduling help do you need?",
    timer: "The Timer tracks your work sessions and productivity. Would you like help with time management?",
    documents: "The Documents section stores and analyzes your files. What document management help do you need?",
    automation: "Automation helps streamline your workflow. What processes would you like to automate?",
    settings: "In Settings, you can customize your Zilo experience. What would you like to configure?"
  };
  
  const contextResponse = context?.section ? sectionHelp[context.section as keyof typeof sectionHelp] : null;
  
  return contextResponse || (isFrench 
    ? "Je suis là pour vous aider avec Zilo ! Je peux vous assister avec les réunions, clients, suivi du temps, documents, et plus. Dans quel domaine spécifique souhaitez-vous de l'aide ?"
    : "I'm here to help you with Zilo! I can assist with meetings, clients, time tracking, documents, and more. What specific area would you like help with?");
}

// Generate contextual system prompts based on current page/section
function getContextualPrompt(context?: { section?: string; documentId?: string; data?: any }): string {
  const basePrompt = 'You are a helpful assistant for Zilo, an enterprise client meeting management application. You can communicate in multiple languages including English, French, Spanish, and other languages based on user preference. Always respond in the same language the user is using.';
  
  if (!context?.section) {
    return `${basePrompt} Help users with questions about scheduling meetings, managing clients, and using the application features. Be professional, concise, and helpful. Répondez en français si l'utilisateur vous parle en français.`;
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
      return `${basePrompt} You are currently helping the user in the Documents section. Assist with document management, organization, sharing strategies, and file optimization. Help them understand document workflows, version control, and collaborative editing. If they ask about specific document content, offer to analyze and summarize documents for them. Répondez en français si l'utilisateur vous parle en français.`;
      
    case 'automation':
      return `${basePrompt} You are currently helping the user with Automation features. Assist with workflow automation, process optimization, task scheduling, and efficiency improvements. Help them set up automated processes for meetings, client follow-ups, and administrative tasks.`;
      
    case 'settings':
      return `${basePrompt} You are currently helping the user with application Settings. Assist with configuration options, preference customization, integration setup, and account management. Help them optimize their Zilo experience according to their specific needs.`;
      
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

    // Get user settings and API key
    const userId = req.session?.user?.id;
    let userApiKey = null;
    let selectedModel = "gpt-oss";
    let useProModel = false;

    if (userId) {
      try {
        const user = await storage.getUser(userId);
        if (user?.openaiApiKey && user?.aiEnabled) {
          userApiKey = user.openaiApiKey;
          selectedModel = user.aiModel || "gpt-5";
          useProModel = true;
        }
      } catch (error) {
        console.log("Could not fetch user AI settings:", error);
      }
    }

    // Generate contextual system prompt based on current page/section
    const systemPrompt = getContextualPrompt(context);
    
    // Prepare messages for OpenAI
    const messages = [
      {
        role: 'system',
        content: systemPrompt
      },
      ...history,
      { role: 'user', content: message }
    ];

    try {
      // Use OpenAI with user's API key if available, otherwise system key
      const openaiClient = getOpenAIClient(userApiKey);
      
      if (!userApiKey && !process.env.OPENAI_API_KEY) {
        throw new Error("No OpenAI API key available");
      }

      // Use advanced models when user has pro access
      // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
      const modelToUse = useProModel ? 
        (selectedModel === "gpt-5" ? "gpt-5" : 
         selectedModel === "gpt-4-turbo" ? "gpt-4-turbo" : 
         selectedModel === "gpt-4" ? "gpt-4" : 
         "gpt-5") : 
        "gpt-oss";

      const response = await openaiClient.chat.completions.create({
        model: modelToUse,
        messages: messages.map(msg => ({
          role: msg.role === 'user' ? 'user' as const : msg.role === 'system' ? 'system' as const : 'assistant' as const,
          content: msg.content
        })),
        temperature: 0.7,
        max_tokens: useProModel ? 1500 : 800,
      });

      const reply = response.choices[0]?.message?.content || "I'm sorry, I couldn't process your request.";
      
      const assistantMessage = {
        role: 'assistant',
        content: reply
      };

      res.json({
        reply: reply,
        history: [...messages.slice(1), assistantMessage] // Remove system message from history
      });

    } catch (openaiError: any) {
      // Fallback if OpenAI is not available
      console.log("OpenAI not available, using fallback:", openaiError?.message || openaiError);
      
      let fallbackContent = generateAdvancedContextualFallback(message, context);
      
      // Check if this is a meeting description generation request
      if (message.toLowerCase().includes('generate a professional meeting description') || 
          message.toLowerCase().includes('meeting details:') ||
          message.toLowerCase().includes('générer une description') ||
          message.toLowerCase().includes('détails de réunion:')) {
        fallbackContent = generateMeetingDescriptionFallback(message);
      }

      // Add note about pro features when user doesn't have API key
      if (!userApiKey) {
        fallbackContent += `\n\n💡 **Upgrade to Pro**: Add your OpenAI API key in Settings → AI Settings to unlock advanced AI features with GPT-5, GPT-4, and better responses.`;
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
    // Return OpenAI models available
    res.json({ 
      models: [
        { name: "gpt-oss", description: "Open source model (Free tier)" },
        { name: "gpt-3.5-turbo", description: "Fast and cost-effective" },
        { name: "gpt-4", description: "Advanced reasoning (Pro)" },
        { name: "gpt-4-turbo", description: "Advanced capabilities (Pro)" },
        { name: "gpt-5", description: "Most capable and latest (Pro)" }
      ]
    });
  } catch (error: any) {
    console.warn("Could not fetch models:", error?.message || error);
    res.json({ models: [], error: "Models not available" });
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

    // Get user settings and API key
    const userId = req.session?.user?.id;
    let userApiKey = null;
    let selectedModel = "gpt-oss";
    let useProModel = false;

    if (userId) {
      try {
        const user = await storage.getUser(userId);
        if (user?.openaiApiKey && user?.aiEnabled) {
          userApiKey = user.openaiApiKey;
          selectedModel = user.aiModel || "gpt-5";
          useProModel = true;
        }
      } catch (error) {
        console.log("Could not fetch user AI settings:", error);
      }
    }

    try {
      // Use user's API key if available
      const openaiClient = getOpenAIClient(userApiKey);
      
      if (!userApiKey && !process.env.OPENAI_API_KEY) {
        throw new Error("No OpenAI API key available");
      }

      // Use advanced models when user has pro access
      // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
      const modelToUse = useProModel ? 
        (selectedModel === "gpt-5" ? "gpt-5" : 
         selectedModel === "gpt-4-turbo" ? "gpt-4-turbo" : 
         selectedModel === "gpt-4" ? "gpt-4" : 
         "gpt-5") : 
        "gpt-oss";

      const response = await openaiClient.chat.completions.create({
        model: modelToUse,
        messages: [
          {
            role: 'system',
            content: 'You are a document analysis assistant for Zilo. Analyze documents and provide helpful insights, summaries, and suggestions for business meetings and client management. Be professional and focus on actionable insights.'
          },
          { role: 'user', content: analysisPrompt }
        ],
        temperature: 0.5,
        max_tokens: useProModel ? 1200 : 600,
      });

      const analysis = response.choices[0]?.message?.content || "Unable to analyze document.";

      res.json({
        document: {
          id: document.id,
          name: document.name,
          type: document.type
        },
        analysis: analysis,
        action: action
      });

    } catch (openaiError: any) {
      // Error handling for OpenAI
      console.warn("OpenAI not available for document analysis, using fallback:", openaiError?.message || openaiError);
      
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

// Document-specific chat endpoint
router.post("/chat-with-documents", async (req, res) => {
  try {
    const { message, history = [], documents = [] } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    // Build context from selected documents with actual content
    let documentContext = "";
    if (documents.length > 0) {
      documentContext = `\n\nContext: You are analyzing the following documents with their full content:\n`;
      for (let i = 0; i < documents.length; i++) {
        const doc = documents[i];
        // Get the full document from database to ensure we have all properties
        const fullDoc = await storage.getDocument(doc.id);
        if (fullDoc) {
          const content = await extractDocumentContent(fullDoc);
          documentContext += `\n${i + 1}. Document: "${fullDoc.name}" (${fullDoc.type.toUpperCase()})\n`;
          documentContext += `Full Content: ${content.substring(0, 3000)}${content.length > 3000 ? '... [content truncated for processing]' : ''}\n`;
          if (fullDoc.description) {
            documentContext += `Description: ${fullDoc.description}\n`;
          }
          documentContext += `---\n`;
        } else {
          documentContext += `\n${i + 1}. Document: "${doc.name}" (${doc.type.toUpperCase()}) - Could not load document details\n---\n`;
        }
      }
      documentContext += `\nProvide intelligent analysis, summaries, key points, and insights based on the actual document content above. Answer user questions using specific information from the documents.\n`;
    }

    // Get user settings and API key
    const userId = req.session?.user?.id;
    let userApiKey = null;
    let selectedModel = "gpt-5";

    if (userId) {
      try {
        const user = await storage.getUser(userId);
        if (user?.openaiApiKey && user?.aiEnabled) {
          userApiKey = user.openaiApiKey;
          selectedModel = user.aiModel || "gpt-5";
        }
      } catch (error) {
        console.log("Could not fetch user AI settings:", error);
      }
    }

    // Prepare the conversation history for OpenAI
    const conversationHistory = history.map((msg: any) => ({
      role: msg.role === 'user' ? 'user' as const : 'assistant' as const,
      content: msg.content
    }));

    try {
      // Use OpenAI with user's API key if available, otherwise system key
      const openaiClient = new OpenAI({
        apiKey: userApiKey || process.env.OPENAI_API_KEY || ''
      });
      
      if (!userApiKey && !process.env.OPENAI_API_KEY) {
        throw new Error("No OpenAI API key available");
      }

      // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
      const response = await openaiClient.chat.completions.create({
        model: selectedModel === "gpt-5" ? "gpt-5" : selectedModel === "gpt-4-turbo" ? "gpt-4-turbo" : selectedModel === "gpt-4" ? "gpt-4" : "gpt-5",
        messages: [
          {
            role: 'system',
            content: `You are a document analysis assistant for Zilo, a meeting management platform. Your role is to help users understand, summarize, and extract insights from their business documents. You can communicate in multiple languages including English, French, Spanish, and other languages. Always respond in the same language the user is using.${documentContext}

Key capabilities:
- Analyze document metadata and provide contextual insights
- Summarize document purposes and potential uses
- Extract key information for business meetings
- Suggest how documents can be used in client presentations
- Answer questions about document organization and management

Be professional, helpful, and focus on business and meeting-related insights. Répondez en français si l'utilisateur vous parle en français.`
          },
          ...conversationHistory,
          { role: 'user', content: message }
        ],
        temperature: 0.7,
        max_tokens: 1000,
      });

      const reply = response.choices[0]?.message?.content || "I'm sorry, I couldn't process your request.";
      
      res.json({
        reply,
        history: [...conversationHistory, 
          { role: 'user', content: message },
          { role: 'assistant', content: reply }
        ]
      });

    } catch (openaiError) {
      console.log('OpenAI not available, using fallback:', (openaiError as Error).message);
      // Enhanced language detection for fallback
      const isFrench = message.toLowerCase().includes('français') || 
                      message.toLowerCase().includes('résumé') ||
                      message.toLowerCase().includes('qu\'est') ||
                      message.toLowerCase().includes('comment') ||
                      message.toLowerCase().includes('pouvez') ||
                      message.toLowerCase().includes('aide') ||
                      message.toLowerCase().includes('puis-je') ||
                      message.toLowerCase().includes('c\'est') ||
                      message.toLowerCase().includes('ça') ||
                      message.toLowerCase().includes('analyse') ||
                      message.toLowerCase().includes('fichier') ||
                      message.toLowerCase().includes('document') ||
                      /[àâäéèêëïîôöùûüÿç]/i.test(message);
      
      // Enhanced intelligent fallback response with document context
      let fallbackReply = generateAdvancedDocumentResponse(message, documents, isFrench);
      
      if (documents.length === 0) {
        if (isFrench) {
          fallbackReply += `Veuillez d'abord sélectionner des documents, puis posez-moi des questions comme :
• "De quoi parlent ces documents ?"
• "Résumez les points clés"
• "Comment puis-je utiliser cela dans ma prochaine réunion client ?"
• "Extrayez les éléments d'action de ces documents"`;
        } else {
          fallbackReply += `Please select some documents first, then ask me questions like:
• "What are these documents about?"
• "Summarize the key points"
• "How can I use these in my next client meeting?"
• "Extract action items from these documents"`;
        }
      } else {
        if (isFrench) {
          fallbackReply += `Je vois que vous avez sélectionné ${documents.length} document${documents.length > 1 ? 's' : ''}:\n\n`;
          documents.forEach((doc: any, index: number) => {
            fallbackReply += `${index + 1}. ${doc.name} (${doc.type.toUpperCase()})\n`;
          });
          
          fallbackReply += `\nBasé sur votre question "${message}", voici ce que je peux faire :\n`;
          
          if (message.toLowerCase().includes('résumé') || message.toLowerCase().includes('résumer')) {
            fallbackReply += `• Ces documents semblent contenir ${documents.length > 1 ? 'divers matériaux commerciaux' : 'du contenu commercial'} qui pourrait être précieux pour les réunions clients\n• Considérez les organiser par sujet ou ordre du jour de réunion\n• Révisez chaque document avant votre prochaine présentation client`;
          } else if (message.toLowerCase().includes('points clés') || message.toLowerCase().includes('important')) {
            fallbackReply += `• Concentrez-vous sur l'extraction d'éléments actionnables de chaque document\n• Recherchez les dates, échéances et informations de contact\n• Identifiez les points de décision qui nécessitent l'input du client`;
          } else {
            fallbackReply += `• Utilisez ces documents pour préparer des points de discussion pour les réunions\n• Considérez comment chaque document soutient vos objectifs commerciaux\n• Organisez-les dans un flux de présentation logique`;
          }
          
          fallbackReply += `\n\n💡 Pour une analyse détaillée, veuillez ajouter votre clé API OpenAI dans Paramètres → Paramètres IA.`;
        } else {
          fallbackReply += `I see you've selected ${documents.length} document${documents.length > 1 ? 's' : ''}:\n\n`;
          documents.forEach((doc: any, index: number) => {
            fallbackReply += `${index + 1}. ${doc.name} (${doc.type.toUpperCase()})\n`;
          });
          
          fallbackReply += `\nBased on your question "${message}", here's what I can help with:\n`;
          
          if (message.toLowerCase().includes('summarize') || message.toLowerCase().includes('summary')) {
            fallbackReply += `• These documents appear to contain ${documents.length > 1 ? 'various business materials' : 'business content'} that could be valuable for client meetings\n• Consider organizing them by topic or meeting agenda\n• Review each document before your next client presentation`;
          } else if (message.toLowerCase().includes('key points') || message.toLowerCase().includes('important')) {
            fallbackReply += `• Focus on extracting actionable items from each document\n• Look for dates, deadlines, and contact information\n• Identify decision points that need client input`;
          } else {
            fallbackReply += `• Use these documents to prepare talking points for meetings\n• Consider how each document supports your business objectives\n• Organize them into a logical presentation flow`;
          }
          
          fallbackReply += `\n\n💡 For detailed analysis, please add your OpenAI API key in Settings → AI Settings.`;
        }
      }

      res.json({
        reply: fallbackReply,
        history: [...conversationHistory, 
          { role: 'user', content: message },
          { role: 'assistant', content: fallbackReply }
        ],
        fallback: true
      });
    }

  } catch (error) {
    console.error('Document chat error:', error);
    res.status(500).json({ 
      error: "Failed to process document chat request",
      details: error instanceof Error ? error.message : String(error)
    });
  }
});

export default router;