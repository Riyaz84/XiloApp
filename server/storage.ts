import {
  users,
  clients,
  meetings,
  meetingChecklists,
  documents,
  type User,
  type UpsertUser,
  type Client,
  type InsertClient,
  type Meeting,
  type InsertMeeting,
  type MeetingWithClient,
  type MeetingChecklist,
  type InsertMeetingChecklist,
  type Document,
  type InsertDocument,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, gte, lte, sql } from "drizzle-orm";

// Interface for storage operations
export interface IStorage {
  // User operations for Firebase Auth
  getUser(id: string): Promise<User | undefined>;
  getUserByFirebaseUid(firebaseUid: string): Promise<User | undefined>;
  createUser(user: UpsertUser): Promise<User>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<UpsertUser>): Promise<User | undefined>;
  
  // Client operations
  getClients(): Promise<Client[]>;
  getClient(id: string): Promise<Client | undefined>;
  createClient(client: InsertClient): Promise<Client>;
  updateClient(id: string, client: Partial<InsertClient>): Promise<Client | undefined>;
  deleteClient(id: string): Promise<boolean>;
  
  // Meeting operations
  getMeetings(): Promise<MeetingWithClient[]>;
  getMeetingsByDateRange(startDate: string, endDate: string): Promise<MeetingWithClient[]>;
  getMeeting(id: string): Promise<MeetingWithClient | undefined>;
  createMeeting(meeting: InsertMeeting): Promise<Meeting>;
  updateMeeting(id: string, meeting: Partial<InsertMeeting>): Promise<Meeting | undefined>;
  deleteMeeting(id: string): Promise<boolean>;
  
  // Analytics
  getMeetingStats(): Promise<{
    todayCount: number;
    weekCount: number;
    totalClients: number;
    completedMeetings: number;
  }>;
  
  // Meeting checklist operations
  getMeetingChecklists(meetingId: string): Promise<MeetingChecklist[]>;
  createMeetingChecklist(checklist: InsertMeetingChecklist): Promise<MeetingChecklist>;
  updateChecklistItem(checklistId: string, itemIndex: number, completed: boolean): Promise<MeetingChecklist>;
  generateMeetingChecklist(meetingId: string, context: { meetingType?: string; clientInfo?: string; duration?: number }): Promise<MeetingChecklist>;
  getChecklistTemplates(): Promise<MeetingChecklist[]>;
  
  // Document operations
  getDocuments(userId: string): Promise<Document[]>;
  getDocument(id: string): Promise<Document | undefined>;
  createDocument(document: InsertDocument): Promise<Document>;
  updateDocument(id: string, updates: Partial<InsertDocument>): Promise<Document | undefined>;
  deleteDocument(id: string): Promise<boolean>;
  
  // Notification operations
  getMeetingsNeedingReminders(reminderTime: Date): Promise<MeetingWithClient[]>;
  markReminderSent(meetingId: string): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  // User operations for Firebase Auth
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByFirebaseUid(firebaseUid: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.firebaseUid, firebaseUid));
    return user;
  }

  async createUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .returning();
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUser(id: string, updates: Partial<UpsertUser>): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  // Client operations
  async getClients(): Promise<Client[]> {
    return await db
      .select()
      .from(clients)
      .orderBy(desc(clients.createdAt));
  }

  async getClient(id: string): Promise<Client | undefined> {
    const [client] = await db
      .select()
      .from(clients)
      .where(eq(clients.id, id));
    return client;
  }

  async createClient(client: InsertClient): Promise<Client> {
    const [newClient] = await db
      .insert(clients)
      .values({ ...client, userId: 'demo-user' })
      .returning();
    return newClient;
  }

  async updateClient(id: string, client: Partial<InsertClient>): Promise<Client | undefined> {
    const [updatedClient] = await db
      .update(clients)
      .set({ ...client, updatedAt: new Date() })
      .where(eq(clients.id, id))
      .returning();
    return updatedClient;
  }

  async deleteClient(id: string): Promise<boolean> {
    const result = await db
      .delete(clients)
      .where(eq(clients.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  // Meeting operations
  async getMeetings(): Promise<MeetingWithClient[]> {
    return await db
      .select({
        id: meetings.id,
        title: meetings.title,
        description: meetings.description,
        type: meetings.type,
        status: meetings.status,
        date: meetings.date,
        time: meetings.time,
        duration: meetings.duration,
        location: meetings.location,
        notes: meetings.notes,
        followUpNotes: meetings.followUpNotes,
        isVideoCall: meetings.isVideoCall,
        videoCallRoomId: meetings.videoCallRoomId,
        transcript: meetings.transcript,
        aiSummary: meetings.aiSummary,
        keyPoints: meetings.keyPoints,
        actionItems: meetings.actionItems,
        speakingTime: meetings.speakingTime,
        engagementScore: meetings.engagementScore,
        sentiment: meetings.sentiment,
        recordingUrl: meetings.recordingUrl,
        reminderSent: meetings.reminderSent,
        reminderSentAt: meetings.reminderSentAt,
        userId: meetings.userId,
        clientId: meetings.clientId,
        createdAt: meetings.createdAt,
        updatedAt: meetings.updatedAt,
        client: clients,
      })
      .from(meetings)
      .innerJoin(clients, eq(meetings.clientId, clients.id))
      .orderBy(desc(meetings.date), desc(meetings.time));
  }

  async getMeetingsByDateRange(startDate: string, endDate: string): Promise<MeetingWithClient[]> {
    return await db
      .select({
        id: meetings.id,
        title: meetings.title,
        description: meetings.description,
        type: meetings.type,
        status: meetings.status,
        date: meetings.date,
        time: meetings.time,
        duration: meetings.duration,
        location: meetings.location,
        notes: meetings.notes,
        followUpNotes: meetings.followUpNotes,
        isVideoCall: meetings.isVideoCall,
        videoCallRoomId: meetings.videoCallRoomId,
        transcript: meetings.transcript,
        aiSummary: meetings.aiSummary,
        keyPoints: meetings.keyPoints,
        actionItems: meetings.actionItems,
        speakingTime: meetings.speakingTime,
        engagementScore: meetings.engagementScore,
        sentiment: meetings.sentiment,
        recordingUrl: meetings.recordingUrl,
        reminderSent: meetings.reminderSent,
        reminderSentAt: meetings.reminderSentAt,
        userId: meetings.userId,
        clientId: meetings.clientId,
        createdAt: meetings.createdAt,
        updatedAt: meetings.updatedAt,
        client: clients,
      })
      .from(meetings)
      .innerJoin(clients, eq(meetings.clientId, clients.id))
      .where(
        and(
          gte(meetings.date, startDate),
          lte(meetings.date, endDate)
        )
      )
      .orderBy(meetings.date, meetings.time);
  }

  async getMeeting(id: string): Promise<MeetingWithClient | undefined> {
    const [meeting] = await db
      .select({
        id: meetings.id,
        title: meetings.title,
        description: meetings.description,
        type: meetings.type,
        status: meetings.status,
        date: meetings.date,
        time: meetings.time,
        duration: meetings.duration,
        location: meetings.location,
        notes: meetings.notes,
        followUpNotes: meetings.followUpNotes,
        isVideoCall: meetings.isVideoCall,
        videoCallRoomId: meetings.videoCallRoomId,
        transcript: meetings.transcript,
        aiSummary: meetings.aiSummary,
        keyPoints: meetings.keyPoints,
        actionItems: meetings.actionItems,
        speakingTime: meetings.speakingTime,
        engagementScore: meetings.engagementScore,
        sentiment: meetings.sentiment,
        recordingUrl: meetings.recordingUrl,
        reminderSent: meetings.reminderSent,
        reminderSentAt: meetings.reminderSentAt,
        userId: meetings.userId,
        clientId: meetings.clientId,
        createdAt: meetings.createdAt,
        updatedAt: meetings.updatedAt,
        client: clients,
      })
      .from(meetings)
      .innerJoin(clients, eq(meetings.clientId, clients.id))
      .where(eq(meetings.id, id));
    return meeting;
  }

  async createMeeting(meeting: InsertMeeting): Promise<Meeting> {
    const [newMeeting] = await db
      .insert(meetings)
      .values({ ...meeting, userId: 'demo-user' })
      .returning();
    return newMeeting;
  }

  async updateMeeting(id: string, meeting: Partial<InsertMeeting>): Promise<Meeting | undefined> {
    const [updatedMeeting] = await db
      .update(meetings)
      .set({ ...meeting, updatedAt: new Date() })
      .where(eq(meetings.id, id))
      .returning();
    return updatedMeeting;
  }

  async deleteMeeting(id: string): Promise<boolean> {
    const result = await db
      .delete(meetings)
      .where(eq(meetings.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  // Analytics
  async getMeetingStats(): Promise<{
    todayCount: number;
    weekCount: number;
    totalClients: number;
    completedMeetings: number;
  }> {
    const today = new Date().toISOString().split('T')[0];
    const weekStart = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    
    const [todayMeetings] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(meetings)
      .where(eq(meetings.date, today));

    const [weekMeetings] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(meetings)
      .where(gte(meetings.date, weekStart));

    const [totalClientsResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(clients);

    const [completedMeetingsResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(meetings)
      .where(eq(meetings.status, 'completed'));

    return {
      todayCount: todayMeetings?.count || 0,
      weekCount: weekMeetings?.count || 0,
      totalClients: totalClientsResult?.count || 0,
      completedMeetings: completedMeetingsResult?.count || 0,
    };
  }

  // Meeting checklist operations
  async getMeetingChecklists(meetingId: string): Promise<MeetingChecklist[]> {
    const checklists = await db
      .select()
      .from(meetingChecklists)
      .where(eq(meetingChecklists.meetingId, meetingId))
      .orderBy(desc(meetingChecklists.createdAt));
    return checklists;
  }

  async createMeetingChecklist(checklistData: InsertMeetingChecklist): Promise<MeetingChecklist> {
    const [checklist] = await db
      .insert(meetingChecklists)
      .values(checklistData)
      .returning();
    return checklist;
  }

  async updateChecklistItem(checklistId: string, itemIndex: number, completed: boolean): Promise<MeetingChecklist> {
    const [existingChecklist] = await db
      .select()
      .from(meetingChecklists)
      .where(eq(meetingChecklists.id, checklistId));

    if (!existingChecklist) {
      throw new Error("Checklist not found");
    }

    const items = existingChecklist.items as any[];
    if (itemIndex >= 0 && itemIndex < items.length) {
      items[itemIndex].completed = completed;
    }

    const completedCount = items.filter(item => item.completed).length;
    const completionPercentage = Math.round((completedCount / items.length) * 100);

    const [updatedChecklist] = await db
      .update(meetingChecklists)
      .set({ 
        items,
        completionPercentage,
        updatedAt: new Date()
      })
      .where(eq(meetingChecklists.id, checklistId))
      .returning();

    return updatedChecklist;
  }

  async generateMeetingChecklist(meetingId: string, context: { meetingType?: string; clientInfo?: string; duration?: number; userId?: string }): Promise<MeetingChecklist> {
    // AI-generated checklist items based on meeting type and context
    const checklistItems = this.generateChecklistItems(context.meetingType || 'general', context);
    
    const checklistData: InsertMeetingChecklist = {
      meetingId,
      userId: context.userId || 'default-user',
      title: `${context.meetingType || 'Meeting'} Preparation Checklist`,
      items: checklistItems,
      isTemplate: 0,
      templateType: context.meetingType,
      aiGenerated: 1,
      completionPercentage: 0
    };

    return this.createMeetingChecklist(checklistData);
  }

  async getChecklistTemplates(): Promise<MeetingChecklist[]> {
    const templates = await db
      .select()
      .from(meetingChecklists)
      .where(eq(meetingChecklists.isTemplate, 1))
      .orderBy(desc(meetingChecklists.createdAt));
    return templates;
  }

  // Document operations
  async getDocuments(userId: string): Promise<Document[]> {
    return await db.select().from(documents).where(eq(documents.userId, userId)).orderBy(desc(documents.createdAt));
  }

  async getDocument(id: string): Promise<Document | undefined> {
    const [document] = await db.select().from(documents).where(eq(documents.id, id));
    return document;
  }

  async createDocument(documentData: InsertDocument): Promise<Document> {
    const [document] = await db.insert(documents).values(documentData).returning();
    return document;
  }

  async updateDocument(id: string, updates: Partial<InsertDocument>): Promise<Document | undefined> {
    const [document] = await db
      .update(documents)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(documents.id, id))
      .returning();
    return document;
  }

  async deleteDocument(id: string): Promise<boolean> {
    const result = await db.delete(documents).where(eq(documents.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  // Notification operations
  async getMeetingsNeedingReminders(reminderTime: Date): Promise<MeetingWithClient[]> {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    
    // Get meetings that:
    // 1. Are scheduled for today
    // 2. Haven't had a reminder sent yet
    // 3. Are starting within 15-20 minutes from now (gives a 5-minute window)
    // 4. Are confirmed or scheduled status (not cancelled)
    
    const reminderTimeStr = `${reminderTime.getHours().toString().padStart(2, '0')}:${reminderTime.getMinutes().toString().padStart(2, '0')}`;
    const fiveMinutesAfter = new Date(reminderTime.getTime() + 5 * 60 * 1000);
    const fiveMinutesAfterStr = `${fiveMinutesAfter.getHours().toString().padStart(2, '0')}:${fiveMinutesAfter.getMinutes().toString().padStart(2, '0')}`;
    
    const result = await db
      .select({
        id: meetings.id,
        title: meetings.title,
        description: meetings.description,
        type: meetings.type,
        status: meetings.status,
        date: meetings.date,
        time: meetings.time,
        duration: meetings.duration,
        location: meetings.location,
        notes: meetings.notes,
        followUpNotes: meetings.followUpNotes,
        isVideoCall: meetings.isVideoCall,
        videoCallRoomId: meetings.videoCallRoomId,
        transcript: meetings.transcript,
        aiSummary: meetings.aiSummary,
        keyPoints: meetings.keyPoints,
        actionItems: meetings.actionItems,
        sentiment: meetings.sentiment,
        speakingTime: meetings.speakingTime,
        engagementScore: meetings.engagementScore,
        recordingUrl: meetings.recordingUrl,
        reminderSent: meetings.reminderSent,
        reminderSentAt: meetings.reminderSentAt,
        userId: meetings.userId,
        clientId: meetings.clientId,
        createdAt: meetings.createdAt,
        updatedAt: meetings.updatedAt,
        client: clients,
      })
      .from(meetings)
      .leftJoin(clients, eq(meetings.clientId, clients.id))
      .where(
        and(
          eq(meetings.date, now.toISOString().split('T')[0]), // Today's date
          eq(meetings.reminderSent, 0), // Reminder not sent yet
          gte(meetings.time, reminderTimeStr), // Meeting time >= reminder time
          lte(meetings.time, fiveMinutesAfterStr), // Meeting time <= reminder time + 5 minutes
          sql`${meetings.status} IN ('scheduled', 'confirmed')` // Only active meetings
        )
      );

    return result.map(row => ({
      ...row,
      client: row.client!,
    }));
  }

  async markReminderSent(meetingId: string): Promise<boolean> {
    const result = await db
      .update(meetings)
      .set({
        reminderSent: 1,
        reminderSentAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(meetings.id, meetingId));
    
    return result.rowCount !== null && result.rowCount > 0;
  }

  private generateChecklistItems(meetingType: string, context: any) {
    const baseItems = [
      { id: '1', text: 'Review meeting agenda and objectives', completed: false, category: 'preparation' },
      { id: '2', text: 'Gather necessary documents and materials', completed: false, category: 'preparation' },
      { id: '3', text: 'Test technology and video conferencing setup', completed: false, category: 'technical' },
      { id: '4', text: 'Send calendar invite with meeting details', completed: false, category: 'logistics' }
    ];

    const typeSpecificItems: Record<string, any[]> = {
      'strategy_review': [
        { id: '5', text: 'Prepare market analysis and competitive landscape', completed: false, category: 'strategy' },
        { id: '6', text: 'Review previous strategic decisions and outcomes', completed: false, category: 'strategy' },
        { id: '7', text: 'Prepare key performance metrics and KPIs', completed: false, category: 'data' }
      ],
      'product_demo': [
        { id: '5', text: 'Set up demo environment and test scenarios', completed: false, category: 'technical' },
        { id: '6', text: 'Prepare customer success stories and case studies', completed: false, category: 'sales' },
        { id: '7', text: 'Create backup demo plan in case of technical issues', completed: false, category: 'contingency' }
      ],
      'sales_presentation': [
        { id: '5', text: 'Research client company and recent news', completed: false, category: 'research' },
        { id: '6', text: 'Prepare customized pricing proposal', completed: false, category: 'sales' },
        { id: '7', text: 'Draft follow-up email templates', completed: false, category: 'follow-up' }
      ]
    };

    const specificItems = typeSpecificItems[meetingType] || [];
    return [...baseItems, ...specificItems];
  }
}

export const storage = new DatabaseStorage();
