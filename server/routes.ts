import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { insertClientSchema, insertDealSchema, insertMeetingSchema, insertContactFormSchema, insertNoteSchema, insertSecretSchema } from "@shared/schema";
import { hasActiveSubscription, PLANS } from "./subscription";
import { z } from "zod";
import { sendEmail, generateMeetingConfirmationEmail } from "./email-service";
import { getNotificationService } from "./notification-service";
import { getUserNotifications, createNotification, markNotificationAsRead, markAllNotificationsAsRead } from "./firebase-notifications";
import authRoutes from "./routes/auth";
import chatbotRoutes from "./routes/chatbot";
import searchRoutes from "./routes/search";
import recommendationsRoutes from "./routes/recommendations";
import analyticsRoutes from "./routes/analytics";
import emailRoutes from "./routes/email";
import checklistRoutes from "./routes/checklist";
import meetingIntegrationsRoutes from "./routes/meeting-integrations";
import automationRoutes from "./routes/automation";
import documentsRoutes from "./routes/documents";
import tasksRoutes from "./routes/tasks";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup authentication and session middleware first
  const { setupAuth } = await import("./replitAuth");
  await setupAuth(app);
  
  // Authentication routes
  app.use("/api/auth", authRoutes);
  
  // Chatbot routes
  app.use("/api/chatbot", chatbotRoutes);
  
  // Search and recommendations routes
  app.use("/api/search", searchRoutes);
  app.use("/api/recommendations", recommendationsRoutes);
  app.use("/api/analytics", analyticsRoutes);
  app.use("/api/email", emailRoutes);
  app.use("/api/checklists", checklistRoutes);
  
  // Meeting integrations routes
  app.use("/api/integrations", meetingIntegrationsRoutes);
  
  // Automation routes
  app.use("/api/automation", automationRoutes);
  
  // Document routes
  app.use("/api/documents", documentsRoutes);
  
  // Task routes
  app.use("/api/tasks", tasksRoutes);
  
  // Dialer routes
  const dialerRoutes = await import("./routes/dialer");
  app.use("/api/dialer", dialerRoutes.default);

  // Object storage routes
  app.post("/api/objects/upload", async (req: any, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error getting upload URL:", error);
      res.status(500).json({ error: "Failed to get upload URL" });
    }
  });

  app.get("/objects/:objectPath(*)", async (req: any, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error downloading object:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.status(404).json({ error: "Object not found" });
      }
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  // Contact form route - public endpoint for assistance requests
  app.post("/api/contact", async (req: any, res) => {
    try {
      // Verify reCAPTCHA token
      const { captchaToken, ...formData } = req.body;
      
      if (!captchaToken) {
        return res.status(400).json({ message: "reCAPTCHA verification required" });
      }

      // Verify reCAPTCHA with Google
      const recaptchaResponse = await fetch("https://www.google.com/recaptcha/api/siteverify", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          secret: process.env.RECAPTCHA_SECRET_KEY || process.env.VITE_RECAPTCHA_SITE_KEY || "",
          response: captchaToken,
        }),
      });

      const recaptchaResult = await recaptchaResponse.json();
      if (!recaptchaResult.success) {
        return res.status(400).json({ message: "reCAPTCHA verification failed" });
      }

      // Parse and validate contact form data
      const contactData = insertContactFormSchema.parse(formData);
      
      // Get optional user ID if authenticated
      const userId = req.session?.user?.id || null;
      
      // Get client IP and user agent for security tracking
      const ipAddress = req.ip || req.connection?.remoteAddress || null;
      const userAgent = req.get('User-Agent') || null;

      // Create contact form submission
      const contactForm = await storage.createContactForm({
        ...contactData,
        userId,
        ipAddress,
        userAgent,
        captchaVerified: 1, // Mark as captcha verified
      });

      // Send notification email to support team
      try {
        await sendEmail({
          to: 'support@xilo.com', // Support team email
          from: 'noreply@xilo.com',
          subject: `New ${contactData.assistanceType} Support Request - ${contactData.subject}`,
          html: `
            <h2>New Support Request</h2>
            <p><strong>From:</strong> ${contactData.name} (${contactData.email})</p>
            <p><strong>Type:</strong> ${contactData.assistanceType}</p>
            <p><strong>Priority:</strong> ${contactData.priority}</p>
            <p><strong>Subject:</strong> ${contactData.subject}</p>
            ${contactData.phone ? `<p><strong>Phone:</strong> ${contactData.phone}</p>` : ''}
            ${contactData.company ? `<p><strong>Company:</strong> ${contactData.company}</p>` : ''}
            <p><strong>Message:</strong></p>
            <p>${contactData.message.replace(/\n/g, '<br>')}</p>
            <hr>
            <p><small>Submitted at: ${new Date().toISOString()}</small></p>
            <p><small>IP: ${ipAddress}</small></p>
          `,
          text: `
New Support Request

From: ${contactData.name} (${contactData.email})
Type: ${contactData.assistanceType}
Priority: ${contactData.priority}
Subject: ${contactData.subject}
${contactData.phone ? `Phone: ${contactData.phone}` : ''}
${contactData.company ? `Company: ${contactData.company}` : ''}

Message:
${contactData.message}

Submitted at: ${new Date().toISOString()}
IP: ${ipAddress}
          `,
        });
        console.log(`✅ Support notification sent for contact form ${contactForm.id}`);
      } catch (emailError: any) {
        console.error('❌ Failed to send support notification:', emailError);
        // Contact form still saved even if email fails
      }

      res.status(201).json({ 
        message: "Contact form submitted successfully",
        id: contactForm.id 
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid form data", errors: error.errors });
      }
      console.error("Error submitting contact form:", error);
      res.status(500).json({ message: "Failed to submit contact form" });
    }
  });

  // User AI Settings routes
  app.get("/api/user/ai-settings", async (req: any, res) => {
    try {
      const userId = req.session?.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized - Please log in" });
      }

      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      res.json({
        openaiApiKey: user.openaiApiKey ? "●●●●●●●●" : null, // Mask the key for security
        aiModel: user.aiModel || "gpt-3.5-turbo",
        aiEnabled: user.aiEnabled ?? true
      });
    } catch (error) {
      console.error("Error fetching AI settings:", error);
      res.status(500).json({ message: "Failed to fetch AI settings" });
    }
  });

  app.put("/api/user/ai-settings", async (req: any, res) => {
    try {
      const userId = req.session?.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized - Please log in" });
      }

      const { openaiApiKey, aiModel, aiEnabled } = req.body;

      // Validate the AI model
      const validModels = ["gpt-3.5-turbo", "gpt-4", "gpt-5"];
      if (aiModel && !validModels.includes(aiModel)) {
        return res.status(400).json({ message: "Invalid AI model selected" });
      }

      // Update user AI settings
      const updates: any = {};
      if (openaiApiKey !== undefined) updates.openaiApiKey = openaiApiKey.trim() || null;
      if (aiModel !== undefined) updates.aiModel = aiModel;
      if (aiEnabled !== undefined) updates.aiEnabled = aiEnabled ? 1 : 0;

      const user = await storage.updateUser(userId, updates);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      res.json({
        message: "AI settings updated successfully",
        settings: {
          openaiApiKey: user.openaiApiKey ? "●●●●●●●●" : null,
          aiModel: user.aiModel,
          aiEnabled: user.aiEnabled
        }
      });
    } catch (error) {
      console.error("Error updating AI settings:", error);
      res.status(500).json({ message: "Failed to update AI settings" });
    }
  });

  // Profile update endpoint
  app.put("/api/user/profile", async (req: any, res) => {
    try {
      const userId = req.session?.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized - Please log in" });
      }

      const { firstName, lastName, displayName, title, timezone } = req.body;

      // Update user profile information
      const updates: any = {};
      if (firstName !== undefined) updates.firstName = firstName.trim() || null;
      if (lastName !== undefined) updates.lastName = lastName.trim() || null;
      if (displayName !== undefined) updates.displayName = displayName.trim() || null;
      if (title !== undefined) updates.title = title.trim() || null;
      if (timezone !== undefined) updates.timezone = timezone;

      const user = await storage.updateUser(userId, updates);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Update session user data
      req.session.user = user;

      res.json({
        message: "Profile updated successfully",
        user: user
      });
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // n8n dashboard route - serve our visual workflow builder
  app.get("/dashboard/n8n*", (req, res) => {
    // Since n8n has startup issues in Replit, redirect to our automation page
    res.redirect(302, "/automation");
  });


  // Client routes
  app.get("/api/clients", async (req: any, res) => {
    try {
      // Get user from session - this app uses Firebase auth with session sync
      const userId = req.session?.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized - Please log in" });
      }

      const clients = await storage.getClientsByUser(userId);
      res.json(clients);
    } catch (error) {
      console.error("Error fetching clients:", error);
      res.status(500).json({ message: "Failed to fetch clients" });
    }
  });

  app.post("/api/clients", async (req: any, res) => {
    try {
      // Get user from session - this app uses Firebase auth with session sync
      const userId = req.session?.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized - Please log in" });
      }

      const clientData = insertClientSchema.parse(req.body);
      const client = await storage.createClient(clientData, userId);
      res.status(201).json(client);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid client data", errors: error.errors });
      }
      console.error("Error creating client:", error);
      res.status(500).json({ message: "Failed to create client" });
    }
  });

  app.put("/api/clients/:id", async (req: any, res) => {
    try {
      // Get user from session for authentication and ownership check
      const userId = req.session?.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized - Please log in" });
      }

      const { id } = req.params;
      
      // First check if the client exists and belongs to this user
      const existingClient = await storage.getClient(id);
      if (!existingClient) {
        return res.status(404).json({ message: "Client not found" });
      }
      
      // Check if user owns this client
      if (existingClient.userId !== userId) {
        return res.status(403).json({ message: "Access denied - You can only update your own clients" });
      }

      const clientData = insertClientSchema.partial().parse(req.body);
      const client = await storage.updateClient(id, clientData);
      if (!client) {
        return res.status(404).json({ message: "Client not found" });
      }
      res.json(client);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid client data", errors: error.errors });
      }
      console.error("Error updating client:", error);
      res.status(500).json({ message: "Failed to update client" });
    }
  });

  app.delete("/api/clients/:id", async (req: any, res) => {
    try {
      // Get user from session for authentication and ownership check
      const userId = req.session?.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized - Please log in" });
      }

      const { id } = req.params;
      
      // Check if the client exists and belongs to this user
      const existingClient = await storage.getClient(id);
      if (!existingClient) {
        return res.status(404).json({ message: "Client not found" });
      }
      
      // Check if user owns this client
      if (existingClient.userId !== userId) {
        return res.status(403).json({ message: "Access denied - You can only delete your own clients" });
      }

      const deleted = await storage.deleteClient(id);
      if (!deleted) {
        return res.status(404).json({ message: "Client not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting client:", error);
      res.status(500).json({ message: "Failed to delete client" });
    }
  });

  // Meeting routes
  app.get("/api/meetings", async (req: any, res) => {
    try {
      // Get user from session for user-specific meetings
      const userId = req.session?.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized - Please log in" });
      }

      const { startDate, endDate } = req.query;
      
      let meetings;
      if (startDate && endDate) {
        // Filter by user AND date range for calendar view
        meetings = await storage.getMeetingsByUserAndDateRange(userId, startDate as string, endDate as string);
      } else {
        meetings = await storage.getMeetingsByUser(userId);
      }
      
      res.json(meetings);
    } catch (error) {
      console.error("Error fetching meetings:", error);
      res.status(500).json({ message: "Failed to fetch meetings" });
    }
  });

  app.get("/api/meetings/:id", async (req: any, res) => {
    try {
      const { id } = req.params;
      const meeting = await storage.getMeeting(id);
      if (!meeting) {
        return res.status(404).json({ message: "Meeting not found" });
      }
      res.json(meeting);
    } catch (error) {
      console.error("Error fetching meeting:", error);
      res.status(500).json({ message: "Failed to fetch meeting" });
    }
  });

  // Public shared meeting endpoint - no authentication required
  app.get("/api/meetings/shared/:id", async (req: any, res) => {
    try {
      const { id } = req.params;
      const meeting = await storage.getMeeting(id);
      
      if (!meeting) {
        return res.status(404).json({ message: "Meeting not found" });
      }

      // Return meeting data with client info for public sharing
      // Include video call info for joining, but keep other sensitive data private
      const publicMeeting = {
        id: meeting.id,
        title: meeting.title,
        description: meeting.description,
        date: meeting.date,
        time: meeting.time,
        duration: meeting.duration,
        location: meeting.location,
        type: meeting.type,
        status: meeting.status,
        isVideoCall: meeting.isVideoCall,
        videoCallRoomId: meeting.videoCallRoomId, // Include for joining video calls
        videoCallPin: meeting.videoCallPin, // Include actual PIN for validation
        client: {
          name: meeting.client.name,
          email: meeting.client.email,
          phone: meeting.client.phone,
          company: meeting.client.company
        }
      };
      
      res.json(publicMeeting);
    } catch (error) {
      console.error("Error fetching shared meeting:", error);
      res.status(500).json({ message: "Failed to fetch meeting details" });
    }
  });

  app.post("/api/meetings", async (req: any, res) => {
    try {
      // Get user from session - this app uses Firebase auth with session sync
      const userId = req.session?.user?.id;
      console.log('Meeting creation - Session user:', req.session?.user);
      console.log('Meeting creation - User ID:', userId);
      
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized - Please log in" });
      }

      const meetingData = insertMeetingSchema.parse(req.body);
      const meeting = await storage.createMeeting(meetingData, userId);
      
      // Get full meeting with client info for email notification
      const meetingWithClient = await storage.getMeeting(meeting.id);
      
      // Send email notification to client if email is provided  
      if (meetingWithClient?.client.email) {
        try {
          const emailContent = generateMeetingConfirmationEmail(
            meetingWithClient.client.name,
            meetingWithClient.title,
            meetingWithClient.date,
            meetingWithClient.time,
            meetingWithClient.duration || 60,
            meetingWithClient.location || 'TBD',
            meetingWithClient.description || undefined,
            'Xilo Team',
            meeting.id,
            process.env.NODE_ENV === 'development' ? 'http://localhost:5000' : 'https://your-app.replit.app'
          );

          await sendEmail({
            to: meetingWithClient.client.email,
            from: process.env.GMAIL_USER || 'noreply@xilo.com', // Gmail SMTP sender
            subject: emailContent.subject,
            html: emailContent.html,
            text: emailContent.text
          });

          console.log(`✅ Email sent successfully to ${meetingWithClient.client.email}`);
        } catch (emailError) {
          console.error('❌ Email failed but meeting saved:', emailError.message);
          // Meeting still created successfully even if email fails
        }
      }
      
      console.log(`✅ Meeting created successfully for client: ${meetingWithClient?.client?.name || 'Unknown'}`)
      
      res.status(201).json(meeting);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid meeting data", errors: error.errors });
      }
      console.error("Error creating meeting:", error);
      res.status(500).json({ message: "Failed to create meeting" });
    }
  });

  app.put("/api/meetings/:id", async (req: any, res) => {
    try {
      // Get user from session for authentication and ownership check
      const userId = req.session?.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized - Please log in" });
      }

      const { id } = req.params;
      
      // First check if the meeting exists and belongs to this user
      const existingMeeting = await storage.getMeeting(id);
      if (!existingMeeting) {
        return res.status(404).json({ message: "Meeting not found" });
      }
      
      // Check if user owns this meeting
      if (existingMeeting.userId !== userId) {
        return res.status(403).json({ message: "Access denied - You can only update your own meetings" });
      }

      const meetingData = insertMeetingSchema.partial().parse(req.body);
      const meeting = await storage.updateMeeting(id, meetingData);
      if (!meeting) {
        return res.status(404).json({ message: "Meeting not found" });
      }
      res.json(meeting);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid meeting data", errors: error.errors });
      }
      console.error("Error updating meeting:", error);
      res.status(500).json({ message: "Failed to update meeting" });
    }
  });

  // CRM API Routes
  app.get("/api/crm/pipeline", async (req: any, res) => {
    try {
      const userId = req.session?.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized - Please log in" });
      }

      // Mock pipeline data - in real app, this would come from database
      const pipelineData = {
        leads: 12,
        prospects: 8,
        activeClients: await storage.getClientsByUser(userId).then(clients => clients.length),
        vipClients: 5,
        leadsTrend: "+3 this week",
        prospectsTrend: "+2 this week"
      };

      res.json(pipelineData);
    } catch (error) {
      console.error("Error fetching pipeline data:", error);
      res.status(500).json({ message: "Failed to fetch pipeline data" });
    }
  });

  app.get("/api/crm/revenue", async (req: any, res) => {
    try {
      const userId = req.session?.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized - Please log in" });
      }

      // Mock revenue data - in real app, this would come from database
      const revenueData = {
        thisMonth: 45200,
        forecast: 52000,
        pipelineValue: 125400,
        growth: "+12%",
        status: "On Track"
      };

      res.json(revenueData);
    } catch (error) {
      console.error("Error fetching revenue data:", error);
      res.status(500).json({ message: "Failed to fetch revenue data" });
    }
  });

  app.get("/api/crm/communications", async (req: any, res) => {
    try {
      const userId = req.session?.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized - Please log in" });
      }

      // Mock communication history - in real app, this would come from database
      const communications = [
        {
          id: "1",
          type: "call",
          client: "TechCorp",
          title: "Call with TechCorp",
          description: "Discussed project timeline and requirements",
          timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
          icon: "phone"
        },
        {
          id: "2",
          type: "email",
          client: "StartupXYZ",
          title: "Email to StartupXYZ",
          description: "Sent proposal and meeting invitation",
          timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(), // 5 hours ago
          icon: "mail"
        },
        {
          id: "3",
          type: "meeting",
          client: "DesignCo",
          title: "Meeting with DesignCo",
          description: "Strategy review session completed",
          timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
          icon: "calendar"
        }
      ];

      res.json(communications);
    } catch (error) {
      console.error("Error fetching communications:", error);
      res.status(500).json({ message: "Failed to fetch communications" });
    }
  });

  app.get("/api/crm/reminders", async (req: any, res) => {
    try {
      const userId = req.session?.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized - Please log in" });
      }

      // Mock follow-up reminders - in real app, this would come from database
      const reminders = [
        {
          id: "1",
          client: "TechCorp",
          title: "Follow-up: TechCorp",
          description: "Send contract amendments - Due: Yesterday",
          priority: "overdue",
          dueDate: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
        },
        {
          id: "2",
          client: "StartupXYZ",
          title: "Check-in: StartupXYZ",
          description: "Schedule progress review meeting",
          priority: "today",
          dueDate: new Date().toISOString()
        },
        {
          id: "3",
          client: "DesignCo",
          title: "Proposal: DesignCo",
          description: "Send updated project proposal",
          priority: "tomorrow",
          dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
        }
      ];

      res.json(reminders);
    } catch (error) {
      console.error("Error fetching reminders:", error);
      res.status(500).json({ message: "Failed to fetch reminders" });
    }
  });

  app.get("/api/crm/health-scores", async (req: any, res) => {
    try {
      const userId = req.session?.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized - Please log in" });
      }

      // Mock client health scores - in real app, this would be calculated from various metrics
      const healthScores = [
        {
          id: "1",
          client: "TechCorp",
          initials: "TC",
          duration: "8 months",
          score: 85,
          status: "healthy"
        },
        {
          id: "2",
          client: "StartupXYZ",
          initials: "SX",
          duration: "3 months",
          score: 65,
          status: "warning"
        },
        {
          id: "3",
          client: "DesignCo",
          initials: "DC",
          duration: "1 month",
          score: 45,
          status: "risk"
        }
      ];

      res.json(healthScores);
    } catch (error) {
      console.error("Error fetching health scores:", error);
      res.status(500).json({ message: "Failed to fetch health scores" });
    }
  });

  app.get("/api/crm/deals", async (req: any, res) => {
    try {
      const userId = req.session?.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized - Please log in" });
      }

      const deals = await storage.getDeals(userId);
      res.json(deals);
    } catch (error) {
      console.error("Error fetching deals:", error);
      res.status(500).json({ message: "Failed to fetch deals" });
    }
  });

  app.post("/api/crm/deals", async (req: any, res) => {
    try {
      const userId = req.session?.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized - Please log in" });
      }

      const dealData = insertDealSchema.parse(req.body);
      const deal = await storage.createDeal(dealData, userId);
      res.status(201).json(deal);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid deal data", errors: error.errors });
      }
      console.error("Error creating deal:", error);
      res.status(500).json({ message: "Failed to create deal" });
    }
  });

  // Handle meeting confirmation/decline from email
  app.get("/api/meeting-response/:id/:action", async (req, res) => {
    try {
      const { id, action } = req.params;
      
      if (!['confirm', 'decline'].includes(action)) {
        return res.status(400).send(`
          <html>
            <head><title>Invalid Action</title></head>
            <body style="font-family: Arial, sans-serif; text-align: center; margin: 50px;">
              <h2>❌ Invalid Action</h2>
              <p>Please use the correct link from your email.</p>
            </body>
          </html>
        `);
      }

      // Check if meeting exists
      const meeting = await storage.getMeeting(id);
      if (!meeting) {
        return res.status(404).send(`
          <html>
            <head><title>Meeting Not Found</title></head>
            <body style="font-family: Arial, sans-serif; text-align: center; margin: 50px;">
              <h2>❌ Meeting Not Found</h2>
              <p>This meeting may have been cancelled or the link is invalid.</p>
            </body>
          </html>
        `);
      }

      // Update meeting status based on action
      const status = action === 'confirm' ? 'confirmed' : 'declined';
      await storage.updateMeeting(id, { status }, meeting.userId);

      // Send success response
      const actionText = action === 'confirm' ? 'confirmed' : 'declined';
      const emoji = action === 'confirm' ? '✅' : '❌';
      const message = action === 'confirm' 
        ? 'Thank you for confirming! We look forward to meeting with you.'
        : 'We understand you can\'t attend. Please contact us if you\'d like to reschedule.';

      res.send(`
        <html>
          <head>
            <title>Meeting ${actionText}</title>
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
          </head>
          <body style="font-family: Arial, sans-serif; text-align: center; margin: 50px; background-color: #f9fafb;">
            <div style="max-width: 500px; margin: 0 auto; background: white; padding: 40px; border-radius: 10px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
              <h2 style="color: #374151;">${emoji} Meeting ${actionText}</h2>
              <p style="color: #6b7280; font-size: 16px;">${message}</p>
              <div style="margin-top: 30px; padding: 20px; background-color: #f3f4f6; border-radius: 8px;">
                <strong>Meeting:</strong> ${meeting.title}<br>
                <strong>Date:</strong> ${new Date(meeting.date).toLocaleDateString()}<br>
                <strong>Time:</strong> ${meeting.time}
              </div>
              <p style="color: #9ca3af; font-size: 14px; margin-top: 30px;">
                This is an automated response from Xilo.
              </p>
            </div>
          </body>
        </html>
      `);

      console.log(`✅ Meeting ${actionText}: ${meeting.title} by client`);
    } catch (error) {
      console.error('Error handling meeting response:', error);
      res.status(500).send(`
        <html>
          <head><title>Error</title></head>
          <body style="font-family: Arial, sans-serif; text-align: center; margin: 50px;">
            <h2>❌ Something went wrong</h2>
            <p>Please contact support if the problem persists.</p>
          </body>
        </html>
      `);
    }
  });

  app.delete("/api/meetings/:id", async (req: any, res) => {
    try {
      // Get user from session for authentication and ownership check
      const userId = req.session?.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized - Please log in" });
      }

      const { id } = req.params;
      
      // Check if the meeting exists and belongs to this user
      const existingMeeting = await storage.getMeeting(id);
      if (!existingMeeting) {
        return res.status(404).json({ message: "Meeting not found" });
      }
      
      // Check if user owns this meeting
      if (existingMeeting.userId !== userId) {
        return res.status(403).json({ message: "Access denied - You can only delete your own meetings" });
      }

      const deleted = await storage.deleteMeeting(id);
      if (!deleted) {
        return res.status(404).json({ message: "Meeting not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting meeting:", error);
      res.status(500).json({ message: "Failed to delete meeting" });
    }
  });

  // Analytics routes
  app.get("/api/analytics/stats", async (req: any, res) => {
    try {
      const stats = await storage.getMeetingStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching analytics:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  app.put("/api/analytics/stats", async (req: any, res) => {
    try {
      const userId = req.session?.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized - Please log in" });
      }

      const { todayCount, totalClients, weekCount, completedMeetings } = req.body;
      
      // Validate the input
      const validFields = ['todayCount', 'totalClients', 'weekCount', 'completedMeetings'];
      const updates: { [key: string]: number } = {};
      
      for (const [key, value] of Object.entries(req.body)) {
        if (validFields.includes(key) && typeof value === 'number' && value >= 0) {
          updates[key] = value;
        }
      }
      
      if (Object.keys(updates).length === 0) {
        return res.status(400).json({ message: "No valid fields to update" });
      }

      const updatedStats = await storage.updateMeetingStats(updates);
      res.json(updatedStats);
    } catch (error) {
      console.error("Error updating analytics:", error);
      res.status(500).json({ message: "Failed to update analytics" });
    }
  });

  // Notes routes
  app.get("/api/notes", async (req: any, res) => {
    try {
      const userId = req.session?.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized - Please log in" });
      }

      const { type, startDate, endDate } = req.query;
      
      let notes;
      if (type === 'calendar' && startDate && endDate) {
        // Filter calendar notes by date range
        notes = await storage.getNotesByDateRange(userId, startDate as string, endDate as string, 'calendar');
      } else {
        notes = await storage.getNotes(userId);
      }
      
      res.json(notes);
    } catch (error) {
      console.error("Error fetching notes:", error);
      res.status(500).json({ message: "Failed to fetch notes" });
    }
  });

  app.post("/api/notes", async (req: any, res) => {
    try {
      const userId = req.session?.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized - Please log in" });
      }

      const noteData = insertNoteSchema.parse(req.body);
      const note = await storage.createNote(noteData, userId);
      res.status(201).json(note);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid note data", errors: error.errors });
      }
      console.error("Error creating note:", error);
      res.status(500).json({ message: "Failed to create note" });
    }
  });

  app.put("/api/notes/:id", async (req: any, res) => {
    try {
      const userId = req.session?.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized - Please log in" });
      }

      const { id } = req.params;
      
      // Check if note exists and belongs to user
      const existingNote = await storage.getNote(id);
      if (!existingNote) {
        return res.status(404).json({ message: "Note not found" });
      }
      
      if (existingNote.userId !== userId) {
        return res.status(403).json({ message: "Access denied - You can only update your own notes" });
      }

      const noteData = insertNoteSchema.partial().parse(req.body);
      const note = await storage.updateNote(id, noteData);
      res.json(note);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid note data", errors: error.errors });
      }
      console.error("Error updating note:", error);
      res.status(500).json({ message: "Failed to update note" });
    }
  });

  app.delete("/api/notes/:id", async (req: any, res) => {
    try {
      const userId = req.session?.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized - Please log in" });
      }

      const { id } = req.params;
      
      // Check if note exists and belongs to user
      const existingNote = await storage.getNote(id);
      if (!existingNote) {
        return res.status(404).json({ message: "Note not found" });
      }
      
      if (existingNote.userId !== userId) {
        return res.status(403).json({ message: "Access denied - You can only delete your own notes" });
      }

      const deleted = await storage.deleteNote(id);
      if (!deleted) {
        return res.status(404).json({ message: "Note not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting note:", error);
      res.status(500).json({ message: "Failed to delete note" });
    }
  });

  // CRM Health Scores route
  app.get("/api/crm/health-scores", async (req: any, res) => {
    try {
      const userId = req.session?.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized - Please log in" });
      }

      // Get clients and meetings for this user
      const clients = await storage.getClients(userId);
      const meetings = await storage.getMeetings(userId);

      // Calculate health scores for each client
      const healthScores = clients.map(client => {
        // Get meetings for this client
        const clientMeetings = meetings.filter(m => m.clientId === client.id);
        const totalMeetings = clientMeetings.length;
        
        // Calculate last contact (most recent meeting)
        const lastMeeting = clientMeetings
          .sort((a, b) => new Date(b.scheduledTime).getTime() - new Date(a.scheduledTime).getTime())[0];
        const lastContact = lastMeeting ? 
          new Date(lastMeeting.scheduledTime).toLocaleDateString() : 'Never';

        // Calculate days since last contact
        const daysSinceContact = lastMeeting ? 
          Math.floor((Date.now() - new Date(lastMeeting.scheduledTime).getTime()) / (1000 * 60 * 60 * 24)) : 
          999;

        // Calculate response rate (meetings completed vs scheduled)
        const completedMeetings = clientMeetings.filter(m => 
          m.status === 'completed' || m.status === 'confirmed'
        ).length;
        const responseRate = totalMeetings > 0 ? Math.round((completedMeetings / totalMeetings) * 100) : 0;

        // Calculate health score based on multiple factors
        let healthScore = 50; // Base score

        // Meeting frequency factor (recent activity is good)
        if (daysSinceContact <= 7) healthScore += 30;
        else if (daysSinceContact <= 14) healthScore += 20;
        else if (daysSinceContact <= 30) healthScore += 10;
        else if (daysSinceContact > 90) healthScore -= 20;

        // Response rate factor
        if (responseRate >= 80) healthScore += 20;
        else if (responseRate >= 60) healthScore += 10;
        else if (responseRate < 40) healthScore -= 15;

        // Meeting volume factor
        if (totalMeetings >= 5) healthScore += 15;
        else if (totalMeetings >= 3) healthScore += 10;
        else if (totalMeetings === 0) healthScore -= 25;

        // Clamp score between 0 and 100
        healthScore = Math.max(0, Math.min(100, healthScore));

        // Determine trend based on recent meeting activity
        const recentMeetings = clientMeetings.filter(m => 
          new Date(m.scheduledTime).getTime() > Date.now() - (30 * 24 * 60 * 60 * 1000)
        ).length;
        const olderMeetings = clientMeetings.filter(m => {
          const meetingTime = new Date(m.scheduledTime).getTime();
          const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
          const sixtyDaysAgo = Date.now() - (60 * 24 * 60 * 60 * 1000);
          return meetingTime <= thirtyDaysAgo && meetingTime > sixtyDaysAgo;
        }).length;

        let trend: 'up' | 'down' | 'stable' = 'stable';
        if (recentMeetings > olderMeetings) trend = 'up';
        else if (recentMeetings < olderMeetings) trend = 'down';

        // Determine engagement level
        let engagement: 'high' | 'medium' | 'low' = 'medium';
        if (healthScore >= 75 && responseRate >= 70) engagement = 'high';
        else if (healthScore <= 40 || responseRate <= 30) engagement = 'low';

        return {
          id: client.id,
          clientName: client.name,
          score: healthScore,
          trend,
          lastContact,
          totalMeetings,
          responseRate,
          engagement
        };
      });

      // Sort by health score descending (show problematic clients first)
      healthScores.sort((a, b) => b.score - a.score);

      res.json(healthScores);
    } catch (error) {
      console.error("Error fetching health scores:", error);
      res.status(500).json({ message: "Failed to fetch health scores" });
    }
  });

  // Secrets routes
  app.get("/api/secrets", async (req: any, res) => {
    try {
      const userId = req.session?.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized - Please log in" });
      }

      const secrets = await storage.getSecrets(userId);
      res.json(secrets);
    } catch (error) {
      console.error("Error fetching secrets:", error);
      res.status(500).json({ message: "Failed to fetch secrets" });
    }
  });

  app.post("/api/secrets", async (req: any, res) => {
    try {
      const userId = req.session?.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized - Please log in" });
      }

      const secretData = insertSecretSchema.parse(req.body);
      const secret = await storage.createSecret(secretData, userId);
      res.status(201).json(secret);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid secret data", errors: error.errors });
      }
      console.error("Error creating secret:", error);
      res.status(500).json({ message: "Failed to create secret" });
    }
  });

  app.put("/api/secrets/:id", async (req: any, res) => {
    try {
      const userId = req.session?.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized - Please log in" });
      }

      const { id } = req.params;
      
      // Check if secret exists and belongs to user
      const existingSecret = await storage.getSecret(id);
      if (!existingSecret) {
        return res.status(404).json({ message: "Secret not found" });
      }
      
      if (existingSecret.userId !== userId) {
        return res.status(403).json({ message: "Access denied - You can only update your own secrets" });
      }

      const secretData = insertSecretSchema.partial().parse(req.body);
      const secret = await storage.updateSecret(id, secretData);
      res.json(secret);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid secret data", errors: error.errors });
      }
      console.error("Error updating secret:", error);
      res.status(500).json({ message: "Failed to update secret" });
    }
  });

  app.delete("/api/secrets/:id", async (req: any, res) => {
    try {
      const userId = req.session?.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized - Please log in" });
      }

      const { id } = req.params;
      
      // Check if secret exists and belongs to user
      const existingSecret = await storage.getSecret(id);
      if (!existingSecret) {
        return res.status(404).json({ message: "Secret not found" });
      }
      
      if (existingSecret.userId !== userId) {
        return res.status(403).json({ message: "Access denied - You can only delete your own secrets" });
      }

      const deleted = await storage.deleteSecret(id);
      if (!deleted) {
        return res.status(404).json({ message: "Secret not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting secret:", error);
      res.status(500).json({ message: "Failed to delete secret" });
    }
  });

  // Subscription routes
  app.get("/api/subscription/status", async (req: any, res) => {
    try {
      // Get user from Firebase UID from the session or query
      const firebaseUid = req.query.firebaseUid || req.session?.firebaseUid;
      
      if (!firebaseUid) {
        return res.json({
          status: "free",
          hasActive: false,
          plan: PLANS["free"]
        });
      }

      // Get user by Firebase UID
      const user = await storage.getUserByFirebaseUid(firebaseUid as string);
      
      if (!user) {
        return res.json({
          status: "free",
          hasActive: false,
          plan: PLANS["free"]
        });
      }

      const status = user.subscriptionStatus || "free";
      const hasActive = status === "active" && 
        !!user.subscriptionEndDate && 
        new Date(user.subscriptionEndDate) > new Date();

      const plan = PLANS[status === "active" ? "pro" : "free"];

      res.json({
        status: hasActive ? "active" : "free",
        hasActive,
        plan
      });
    } catch (error) {
      console.error("Error fetching subscription status:", error);
      res.status(500).json({ message: "Failed to fetch subscription status" });
    }
  });

  // Stripe payment intent for one-time payments
  app.post("/api/create-payment-intent", async (req, res) => {
    try {
      if (!process.env.STRIPE_SECRET_KEY) {
        return res.status(500).json({ 
          message: "Stripe not configured. Please add STRIPE_SECRET_KEY environment variable." 
        });
      }

      const Stripe = (await import('stripe')).default;
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
        apiVersion: "2023-10-16",
      });

      const { amount } = req.body;
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency: "usd",
      });
      
      res.json({ clientSecret: paymentIntent.client_secret });
    } catch (error: any) {
      console.error("Payment intent error:", error);
      res.status(500).json({ message: "Error creating payment intent: " + error.message });
    }
  });

  // Stripe subscription route
  app.post("/api/create-subscription", async (req: any, res) => {
    try {
      if (!process.env.STRIPE_SECRET_KEY) {
        return res.status(500).json({ 
          message: "Stripe not configured. Please add STRIPE_SECRET_KEY environment variable." 
        });
      }

      const Stripe = (await import('stripe')).default;
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
        apiVersion: "2023-10-16",
      });

      // Get user from session (Firebase auth)
      const user = req.session?.user;
      if (!user) {
        return res.status(401).json({ message: "Unauthorized - Please log in" });
      }

      // Check if user already has a subscription
      if (user.stripeSubscriptionId) {
        const subscription = await stripe.subscriptions.retrieve(user.stripeSubscriptionId);
        const invoice = await stripe.invoices.retrieve(subscription.latest_invoice as string, {
          expand: ['payment_intent']
        });

        return res.json({
          subscriptionId: subscription.id,
          clientSecret: (invoice.payment_intent as any)?.client_secret,
        });
      }

      if (!user.email) {
        throw new Error('No user email on file');
      }

      // Create Stripe customer
      const customer = await stripe.customers.create({
        email: user.email,
        name: user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : user.email,
      });

      // First create or get the product
      let product;
      try {
        product = await stripe.products.retrieve('prod_xilo_pro');
      } catch (error) {
        // Product doesn't exist, create it
        product = await stripe.products.create({
          id: 'prod_xilo_pro',
          name: 'Xilo Pro Plan',
          description: 'Advanced features for business professionals',
        });
      }

      // Create or get the price for this product
      let price;
      try {
        const prices = await stripe.prices.list({
          product: product.id,
          currency: 'usd',
          recurring: { interval: 'month' },
          unit_amount: 2900,
          active: true,
        });
        price = prices.data[0];
      } catch (error) {
        price = null;
      }

      if (!price) {
        price = await stripe.prices.create({
          product: product.id,
          currency: 'usd',
          unit_amount: 2900, // $29/month
          recurring: {
            interval: 'month'
          },
        });
      }

      // Create subscription with the price
      const subscription = await stripe.subscriptions.create({
        customer: customer.id,
        items: [{
          price: price.id,
        }],
        payment_behavior: 'default_incomplete',
        expand: ['latest_invoice.payment_intent'],
      });

      // Update user with Stripe customer and subscription info
      // NOTE: Keep status as 'free' until payment succeeds via webhook
      await storage.updateUser(user.id, {
        stripeCustomerId: customer.id,
        stripeSubscriptionId: subscription.id
        // subscriptionStatus remains 'free' until payment webhook confirms success
      });

      const invoice = subscription.latest_invoice as any;
      
      res.json({
        subscriptionId: subscription.id,
        clientSecret: invoice.payment_intent?.client_secret,
      });
    } catch (error: any) {
      console.error("Stripe subscription error:", error);
      res.status(500).json({ message: "Failed to create subscription: " + error.message });
    }
  });

  // Stripe webhook handler for successful payments
  app.post("/api/stripe-webhook", (req: any, res: any, next: any) => {
    // Parse raw body for Stripe webhook signature verification
    if (req.headers['content-type'] === 'application/json') {
      let data = '';
      req.setEncoding('utf8');
      req.on('data', (chunk: any) => { data += chunk; });
      req.on('end', () => {
        req.body = data;
        next();
      });
    } else {
      next();
    }
  }, async (req: any, res) => {
    try {
      if (!process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_WEBHOOK_SECRET) {
        console.error('Missing Stripe configuration');
        return res.status(400).send('Webhook configuration error');
      }

      const Stripe = (await import('stripe')).default;
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
        apiVersion: "2023-10-16",
      });

      const sig = req.headers['stripe-signature'];
      let event;

      try {
        event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
      } catch (err: any) {
        console.error('Webhook signature verification failed:', err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
      }

      // Handle successful payment events
      if (event.type === 'invoice.payment_succeeded') {
        const invoice = event.data.object as any;
        const subscriptionId = invoice.subscription;

        if (subscriptionId) {
          // Find user by Stripe subscription ID and upgrade to premium
          const user = await storage.getUserByStripeSubscriptionId(subscriptionId);
          if (user) {
            await storage.updateUser(user.id, {
              subscriptionStatus: 'active',
              subscriptionEndDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days from now
            });
            console.log(`User ${user.id} upgraded to premium via webhook`);
          }
        }
      }
      
      // Handle subscription cancellation
      else if (event.type === 'customer.subscription.deleted') {
        const subscription = event.data.object as any;
        const user = await storage.getUserByStripeSubscriptionId(subscription.id);
        if (user) {
          await storage.updateUser(user.id, {
            subscriptionStatus: 'cancelled'
          });
          console.log(`User ${user.id} subscription cancelled via webhook`);
        }
      }

      res.json({received: true});
    } catch (error: any) {
      console.error('Stripe webhook error:', error);
      res.status(500).json({ error: 'Webhook processing failed' });
    }
  });


  const httpServer = createServer(app);
  
  // WebSocket server for video calling
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  interface CallRoom {
    id: string;
    participants: Map<string, WebSocket>;
    meetingId?: string;
    pinCode?: string;
    organizer?: string;
  }
  
  const callRooms = new Map<string, CallRoom>();
  
  wss.on('connection', (ws: WebSocket, req) => {
    let userId: string | null = null;
    let currentRoom: string | null = null;
    
    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        
        switch (message.type) {
          case 'join-room':
            userId = message.userId;
            currentRoom = message.roomId;
            const providedPin = message.pinCode;
            const isOrganizer = message.isOrganizer;
            
            if (!userId || !currentRoom) break;
            
            if (!callRooms.has(currentRoom)) {
              callRooms.set(currentRoom, {
                id: currentRoom,
                participants: new Map(),
                meetingId: message.meetingId,
                pinCode: message.roomPin,
                organizer: isOrganizer ? userId : undefined
              });
            }
            
            const room = callRooms.get(currentRoom)!;
            
            // Validate pin code if room has one and user is not the organizer
            if (room.pinCode && !isOrganizer && providedPin !== room.pinCode) {
              ws.send(JSON.stringify({
                type: 'join-error',
                error: 'Invalid pin code',
                code: 'INVALID_PIN'
              }));
              break;
            }
            
            room.participants.set(userId, ws);
            
            // Notify other participants
            room.participants.forEach((participantWs, participantId) => {
              if (participantId !== userId && participantWs.readyState === WebSocket.OPEN) {
                participantWs.send(JSON.stringify({
                  type: 'user-joined',
                  userId: userId
                }));
              }
            });
            
            // Send existing participants to new user
            const existingUsers = Array.from(room.participants.keys()).filter(id => id !== userId);
            ws.send(JSON.stringify({
              type: 'existing-users',
              users: existingUsers
            }));
            break;
            
          case 'webrtc-offer':
          case 'webrtc-answer':
          case 'webrtc-ice-candidate':
            if (currentRoom) {
              const room = callRooms.get(currentRoom);
              if (room && room.participants.has(message.targetUserId)) {
                const targetWs = room.participants.get(message.targetUserId)!;
                if (targetWs.readyState === WebSocket.OPEN) {
                  targetWs.send(JSON.stringify({
                    ...message,
                    fromUserId: userId
                  }));
                }
              }
            }
            break;
            
          case 'leave-room':
            if (currentRoom && userId) {
              const room = callRooms.get(currentRoom);
              if (room) {
                room.participants.delete(userId);
                
                // Notify other participants
                room.participants.forEach((participantWs) => {
                  if (participantWs.readyState === WebSocket.OPEN) {
                    participantWs.send(JSON.stringify({
                      type: 'user-left',
                      userId: userId
                    }));
                  }
                });
                
                // Clean up empty rooms
                if (room.participants.size === 0) {
                  callRooms.delete(currentRoom);
                }
              }
            }
            break;
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });
    
    ws.on('close', () => {
      if (currentRoom && userId) {
        const room = callRooms.get(currentRoom);
        if (room) {
          room.participants.delete(userId);
          
          // Notify other participants
          room.participants.forEach((participantWs) => {
            if (participantWs.readyState === WebSocket.OPEN) {
              participantWs.send(JSON.stringify({
                type: 'user-left',
                userId: userId
              }));
            }
          });
          
          // Clean up empty rooms
          if (room.participants.size === 0) {
            callRooms.delete(currentRoom);
          }
        }
      }
    });
  });

  // Firebase notification endpoints
  app.get("/api/notifications", async (req: any, res) => {
    try {
      // Get user from Firebase UID from the session or query
      const firebaseUid = req.query.firebaseUid || req.session?.firebaseUid;
      
      if (!firebaseUid) {
        return res.status(401).json({ message: "Authentication required" });
      }

      // Get user by Firebase UID to get the internal user ID
      const user = await storage.getUserByFirebaseUid(firebaseUid as string);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const notifications = await getUserNotifications(user.id);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  app.post("/api/notifications", async (req: any, res) => {
    try {
      // Get user from Firebase UID from the session or query
      const firebaseUid = req.query.firebaseUid || req.session?.firebaseUid || req.body.firebaseUid;
      
      if (!firebaseUid) {
        return res.status(401).json({ message: "Authentication required" });
      }

      // Get user by Firebase UID to get the internal user ID
      const user = await storage.getUserByFirebaseUid(firebaseUid as string);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const { title, message, type = 'system', data = {} } = req.body;
      
      if (!title || !message) {
        return res.status(400).json({ message: "Title and message are required" });
      }

      const success = await createNotification({
        userId: user.id,
        title,
        message,
        type,
        read: false,
        data
      });

      if (success) {
        res.status(201).json({ message: "Notification created successfully" });
      } else {
        res.status(500).json({ message: "Failed to create notification" });
      }
    } catch (error) {
      console.error("Error creating notification:", error);
      res.status(500).json({ message: "Failed to create notification" });
    }
  });

  app.patch("/api/notifications/:id/read", async (req: any, res) => {
    try {
      const { id } = req.params;
      const success = await markNotificationAsRead(id);
      
      if (success) {
        res.json({ message: "Notification marked as read" });
      } else {
        res.status(404).json({ message: "Notification not found or failed to update" });
      }
    } catch (error) {
      console.error("Error marking notification as read:", error);
      res.status(500).json({ message: "Failed to mark notification as read" });
    }
  });

  app.patch("/api/notifications/read-all", async (req: any, res) => {
    try {
      // Get user from Firebase UID from the session or query
      const firebaseUid = req.query.firebaseUid || req.session?.firebaseUid || req.body.firebaseUid;
      
      if (!firebaseUid) {
        return res.status(401).json({ message: "Authentication required" });
      }

      // Get user by Firebase UID to get the internal user ID
      const user = await storage.getUserByFirebaseUid(firebaseUid as string);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const success = await markAllNotificationsAsRead(user.id);
      
      if (success) {
        res.json({ message: "All notifications marked as read" });
      } else {
        res.status(500).json({ message: "Failed to mark notifications as read" });
      }
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
      res.status(500).json({ message: "Failed to mark all notifications as read" });
    }
  });

  // Test endpoints for notification service
  app.get("/api/notifications/status", async (req: any, res) => {
    try {
      const notificationService = getNotificationService(storage);
      res.json({
        isRunning: notificationService.isServiceRunning(),
        message: notificationService.isServiceRunning() 
          ? "Notification service is running and checking for meeting reminders" 
          : "Notification service is not running"
      });
    } catch (error) {
      console.error("Error checking notification status:", error);
      res.status(500).json({ message: "Failed to check notification status" });
    }
  });

  app.post("/api/notifications/test-reminder/:meetingId", async (req: any, res) => {
    try {
      const { meetingId } = req.params;
      const notificationService = getNotificationService(storage);
      const success = await notificationService.sendTestReminder(meetingId);
      
      if (success) {
        res.json({ message: "Test reminder sent successfully" });
      } else {
        res.status(400).json({ message: "Failed to send test reminder" });
      }
    } catch (error) {
      console.error("Error sending test reminder:", error);
      res.status(500).json({ message: "Failed to send test reminder" });
    }
  });
  
  return httpServer;
}
