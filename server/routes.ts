import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertClientSchema, insertMeetingSchema } from "@shared/schema";
import { hasActiveSubscription, PLANS } from "./subscription";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Client routes
  app.get("/api/clients", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const clients = await storage.getClients(userId);
      res.json(clients);
    } catch (error) {
      console.error("Error fetching clients:", error);
      res.status(500).json({ message: "Failed to fetch clients" });
    }
  });

  app.post("/api/clients", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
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

  app.put("/api/clients/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      const clientData = insertClientSchema.partial().parse(req.body);
      const client = await storage.updateClient(id, clientData, userId);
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

  app.delete("/api/clients/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      const deleted = await storage.deleteClient(id, userId);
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
  app.get("/api/meetings", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { startDate, endDate } = req.query;
      
      let meetings;
      if (startDate && endDate) {
        meetings = await storage.getMeetingsByDateRange(userId, startDate as string, endDate as string);
      } else {
        meetings = await storage.getMeetings(userId);
      }
      
      res.json(meetings);
    } catch (error) {
      console.error("Error fetching meetings:", error);
      res.status(500).json({ message: "Failed to fetch meetings" });
    }
  });

  app.get("/api/meetings/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      const meeting = await storage.getMeeting(id, userId);
      if (!meeting) {
        return res.status(404).json({ message: "Meeting not found" });
      }
      res.json(meeting);
    } catch (error) {
      console.error("Error fetching meeting:", error);
      res.status(500).json({ message: "Failed to fetch meeting" });
    }
  });

  app.post("/api/meetings", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const meetingData = insertMeetingSchema.parse(req.body);
      const meeting = await storage.createMeeting(meetingData, userId);
      res.status(201).json(meeting);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid meeting data", errors: error.errors });
      }
      console.error("Error creating meeting:", error);
      res.status(500).json({ message: "Failed to create meeting" });
    }
  });

  app.put("/api/meetings/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      const meetingData = insertMeetingSchema.partial().parse(req.body);
      const meeting = await storage.updateMeeting(id, meetingData, userId);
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

  app.delete("/api/meetings/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      const deleted = await storage.deleteMeeting(id, userId);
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
  app.get("/api/analytics/stats", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const stats = await storage.getMeetingStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching analytics:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  // Subscription routes
  app.get("/api/subscription/status", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      const hasActive = await hasActiveSubscription(userId);
      
      res.json({
        status: user?.subscriptionStatus || "free",
        hasActive,
        plan: PLANS[user?.subscriptionStatus || "free"]
      });
    } catch (error) {
      console.error("Error fetching subscription status:", error);
      res.status(500).json({ message: "Failed to fetch subscription status" });
    }
  });

  // Stripe subscription route (placeholder)
  app.post("/api/create-subscription", isAuthenticated, async (req: any, res) => {
    try {
      // This will be implemented once Stripe keys are provided
      res.status(501).json({ 
        message: "Stripe integration not configured. Please add STRIPE_SECRET_KEY and VITE_STRIPE_PUBLIC_KEY environment variables." 
      });
    } catch (error) {
      console.error("Stripe subscription error:", error);
      res.status(500).json({ message: "Failed to create subscription" });
    }
  });

  // PayPal subscription route (placeholder)
  app.post("/api/paypal/create-subscription", isAuthenticated, async (req: any, res) => {
    try {
      // This will be implemented once PayPal keys are provided
      res.status(501).json({ 
        message: "PayPal integration not configured. Please add PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET environment variables." 
      });
    } catch (error) {
      console.error("PayPal subscription error:", error);
      res.status(500).json({ message: "Failed to create PayPal subscription" });
    }
  });

  const httpServer = createServer(app);
  
  // WebSocket server for video calling
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  interface CallRoom {
    id: string;
    participants: Map<string, WebSocket>;
    meetingId?: string;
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
            
            if (!userId || !currentRoom) break;
            
            if (!callRooms.has(currentRoom)) {
              callRooms.set(currentRoom, {
                id: currentRoom,
                participants: new Map(),
                meetingId: message.meetingId
              });
            }
            
            const room = callRooms.get(currentRoom)!;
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
  
  return httpServer;
}
