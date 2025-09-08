import {
  users,
  clients,
  deals,
  meetings,
  meetingChecklists,
  documents,
  contactForms,
  notes,
  secrets,
  tasks,
  type User,
  type UpsertUser,
  type Client,
  type InsertClient,
  type Deal,
  type InsertDeal,
  type Meeting,
  type InsertMeeting,
  type MeetingWithClient,
  type MeetingChecklist,
  type InsertMeetingChecklist,
  type Document,
  type InsertDocument,
  type SelectContactForm,
  type InsertContactForm,
  type SelectNote,
  type InsertNote,
  type SelectSecret,
  type InsertSecret,
  type InsertTask,
  type SelectTask,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, gte, lte, sql } from "drizzle-orm";
import crypto from "crypto";

// Encryption utility for secrets
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'default-key-for-dev-change-in-prod';
const ALGORITHM = 'aes-256-gcm';

function encrypt(text: string): string {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipher(ALGORITHM, ENCRYPTION_KEY);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
}

function decrypt(encryptedText: string): string {
  const parts = encryptedText.split(':');
  const iv = Buffer.from(parts[0], 'hex');
  const encryptedData = parts[1];
  const decipher = crypto.createDecipher(ALGORITHM, ENCRYPTION_KEY);
  let decrypted = decipher.update(encryptedData, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

// Interface for storage operations
export interface IStorage {
  // User operations for Firebase Auth
  getUser(id: string): Promise<User | undefined>;
  getUserByFirebaseUid(firebaseUid: string): Promise<User | undefined>;
  getUserByStripeSubscriptionId(stripeSubscriptionId: string): Promise<User | undefined>;
  createUser(user: UpsertUser): Promise<User>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<UpsertUser>): Promise<User | undefined>;
  
  // Client operations
  getClients(): Promise<Client[]>;
  getClient(id: string): Promise<Client | undefined>;
  createClient(client: InsertClient, userId: string): Promise<Client>;
  updateClient(id: string, client: Partial<InsertClient>): Promise<Client | undefined>;
  deleteClient(id: string): Promise<boolean>;
  
  // Deal operations
  getDeals(userId: string): Promise<Deal[]>;
  getDeal(id: string): Promise<Deal | undefined>;
  createDeal(deal: InsertDeal, userId: string): Promise<Deal>;
  updateDeal(id: string, deal: Partial<InsertDeal>): Promise<Deal | undefined>;
  deleteDeal(id: string): Promise<boolean>;
  
  // Meeting operations
  getMeetings(): Promise<MeetingWithClient[]>;
  getMeetingsByDateRange(startDate: string, endDate: string): Promise<MeetingWithClient[]>;
  getMeetingsByUserAndDateRange(userId: string, startDate: string, endDate: string): Promise<MeetingWithClient[]>;
  getMeeting(id: string): Promise<MeetingWithClient | undefined>;
  createMeeting(meeting: InsertMeeting, userId: string): Promise<Meeting>;
  updateMeeting(id: string, meeting: Partial<InsertMeeting>): Promise<Meeting | undefined>;
  deleteMeeting(id: string): Promise<boolean>;
  
  // Analytics
  getMeetingStats(): Promise<{
    todayCount: number;
    weekCount: number;
    totalClients: number;
    completedMeetings: number;
  }>;
  updateMeetingStats(updates: { [key: string]: number }): Promise<{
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
  
  // Contact form operations
  createContactForm(contactForm: InsertContactForm & { ipAddress?: string; userAgent?: string; captchaVerified: number; userId?: string }): Promise<SelectContactForm>;
  getContactForms(): Promise<SelectContactForm[]>;
  getContactForm(id: string): Promise<SelectContactForm | undefined>;
  updateContactFormStatus(id: string, status: string): Promise<SelectContactForm | undefined>;
  
  // Notes operations
  getNotes(userId: string): Promise<SelectNote[]>;
  getNotesByDateRange(userId: string, startDate: string, endDate: string, category?: string): Promise<SelectNote[]>;
  getNote(id: string): Promise<SelectNote | undefined>;
  createNote(note: InsertNote, userId: string): Promise<SelectNote>;
  updateNote(id: string, note: Partial<InsertNote>): Promise<SelectNote | undefined>;
  deleteNote(id: string): Promise<boolean>;
  
  // Secrets operations
  getSecrets(userId: string): Promise<(SelectSecret & { password?: string })[]>;
  getSecret(id: string): Promise<(SelectSecret & { password?: string }) | undefined>;
  createSecret(secret: InsertSecret, userId: string): Promise<SelectSecret>;
  updateSecret(id: string, secret: Partial<InsertSecret>): Promise<SelectSecret | undefined>;
  deleteSecret(id: string): Promise<boolean>;
  
  // Task operations
  getTasks(userId: string): Promise<SelectTask[]>;
  getTask(id: string, userId: string): Promise<SelectTask | undefined>;
  createTask(task: InsertTask & { userId: string }): Promise<SelectTask>;
  updateTask(id: string, updates: Partial<InsertTask>, userId: string): Promise<SelectTask | undefined>;
  deleteTask(id: string, userId: string): Promise<boolean>;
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

  async getClientsByUser(userId: string): Promise<Client[]> {
    return await db
      .select()
      .from(clients)
      .where(eq(clients.userId, userId))
      .orderBy(desc(clients.createdAt));
  }

  async getClient(id: string): Promise<Client | undefined> {
    const [client] = await db
      .select()
      .from(clients)
      .where(eq(clients.id, id));
    return client;
  }

  async createClient(client: InsertClient, userId: string): Promise<Client> {
    const [newClient] = await db
      .insert(clients)
      .values({ ...client, userId })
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

  // Deal operations
  async getDeals(userId: string): Promise<Deal[]> {
    return await db
      .select()
      .from(deals)
      .where(eq(deals.userId, userId))
      .orderBy(desc(deals.createdAt));
  }

  async getDeal(id: string): Promise<Deal | undefined> {
    const [deal] = await db
      .select()
      .from(deals)
      .where(eq(deals.id, id));
    return deal;
  }

  async createDeal(dealData: InsertDeal, userId: string): Promise<Deal> {
    const [deal] = await db
      .insert(deals)
      .values({ ...dealData, userId })
      .returning();
    return deal;
  }

  async updateDeal(id: string, dealData: Partial<InsertDeal>): Promise<Deal | undefined> {
    const [deal] = await db
      .update(deals)
      .set({ ...dealData, updatedAt: new Date() })
      .where(eq(deals.id, id))
      .returning();
    return deal;
  }

  async deleteDeal(id: string): Promise<boolean> {
    const result = await db
      .delete(deals)
      .where(eq(deals.id, id));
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
        videoCallPin: meetings.videoCallPin,
        transcript: meetings.transcript,
        aiSummary: meetings.aiSummary,
        keyPoints: meetings.keyPoints,
        actionItems: meetings.actionItems,
        speakingTime: meetings.speakingTime,
        engagementScore: meetings.engagementScore,
        sentiment: meetings.sentiment,
        recordingUrl: meetings.recordingUrl,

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

  async getMeetingsByUser(userId: string): Promise<MeetingWithClient[]> {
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
        videoCallPin: meetings.videoCallPin,
        transcript: meetings.transcript,
        aiSummary: meetings.aiSummary,
        keyPoints: meetings.keyPoints,
        actionItems: meetings.actionItems,
        speakingTime: meetings.speakingTime,
        engagementScore: meetings.engagementScore,
        sentiment: meetings.sentiment,
        recordingUrl: meetings.recordingUrl,

        userId: meetings.userId,
        clientId: meetings.clientId,
        createdAt: meetings.createdAt,
        updatedAt: meetings.updatedAt,
        client: clients,
      })
      .from(meetings)
      .innerJoin(clients, eq(meetings.clientId, clients.id))
      .where(eq(meetings.userId, userId))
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
        videoCallPin: meetings.videoCallPin,
        transcript: meetings.transcript,
        aiSummary: meetings.aiSummary,
        keyPoints: meetings.keyPoints,
        actionItems: meetings.actionItems,
        speakingTime: meetings.speakingTime,
        engagementScore: meetings.engagementScore,
        sentiment: meetings.sentiment,
        recordingUrl: meetings.recordingUrl,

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

  async getMeetingsByUserAndDateRange(userId: string, startDate: string, endDate: string): Promise<MeetingWithClient[]> {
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
        videoCallPin: meetings.videoCallPin,
        transcript: meetings.transcript,
        aiSummary: meetings.aiSummary,
        keyPoints: meetings.keyPoints,
        actionItems: meetings.actionItems,
        speakingTime: meetings.speakingTime,
        engagementScore: meetings.engagementScore,
        sentiment: meetings.sentiment,
        recordingUrl: meetings.recordingUrl,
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
          eq(meetings.userId, userId),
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
        videoCallPin: meetings.videoCallPin,
        transcript: meetings.transcript,
        aiSummary: meetings.aiSummary,
        keyPoints: meetings.keyPoints,
        actionItems: meetings.actionItems,
        speakingTime: meetings.speakingTime,
        engagementScore: meetings.engagementScore,
        sentiment: meetings.sentiment,
        recordingUrl: meetings.recordingUrl,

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

  async createMeeting(meeting: InsertMeeting, userId: string): Promise<Meeting> {
    const [newMeeting] = await db
      .insert(meetings)
      .values({ ...meeting, userId })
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

  async updateMeetingStats(updates: { [key: string]: number }): Promise<{
    todayCount: number;
    weekCount: number;
    totalClients: number;
    completedMeetings: number;
  }> {
    // For this demo, we'll return mock updated stats
    // In a real implementation, you might store these in a dashboard_stats table
    const currentStats = await this.getMeetingStats();
    
    return {
      todayCount: updates.todayCount !== undefined ? updates.todayCount : currentStats.todayCount,
      weekCount: updates.weekCount !== undefined ? updates.weekCount : currentStats.weekCount,
      totalClients: updates.totalClients !== undefined ? updates.totalClients : currentStats.totalClients,
      completedMeetings: updates.completedMeetings !== undefined ? updates.completedMeetings : currentStats.completedMeetings,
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

  // Contact form operations
  async createContactForm(contactFormData: InsertContactForm & { ipAddress?: string; userAgent?: string; captchaVerified: number; userId?: string }): Promise<SelectContactForm> {
    const [contactForm] = await db.insert(contactForms).values(contactFormData).returning();
    return contactForm;
  }

  async getContactForms(): Promise<SelectContactForm[]> {
    return await db.select().from(contactForms).orderBy(desc(contactForms.createdAt));
  }

  async getContactForm(id: string): Promise<SelectContactForm | undefined> {
    const [contactForm] = await db.select().from(contactForms).where(eq(contactForms.id, id));
    return contactForm;
  }

  async updateContactFormStatus(id: string, status: string): Promise<SelectContactForm | undefined> {
    const [contactForm] = await db
      .update(contactForms)
      .set({ status, updatedAt: new Date() })
      .where(eq(contactForms.id, id))
      .returning();
    return contactForm;
  }

  // Notes operations
  async getNotes(userId: string): Promise<SelectNote[]> {
    return await db
      .select()
      .from(notes)
      .where(eq(notes.userId, userId))
      .orderBy(desc(notes.isPinned), desc(notes.updatedAt));
  }

  async getNotesByDateRange(userId: string, startDate: string, endDate: string, category?: string): Promise<SelectNote[]> {
    const conditions = [
      eq(notes.userId, userId),
      gte(notes.date || "", startDate),
      lte(notes.date || "", endDate),
    ];
    
    if (category) {
      conditions.push(eq(notes.category, category));
    }

    return await db
      .select()
      .from(notes)
      .where(and(...conditions))
      .orderBy(desc(notes.date), desc(notes.updatedAt));
  }

  async getNote(id: string): Promise<SelectNote | undefined> {
    const [note] = await db
      .select()
      .from(notes)
      .where(eq(notes.id, id));
    return note;
  }

  async createNote(noteData: InsertNote, userId: string): Promise<SelectNote> {
    const [note] = await db
      .insert(notes)
      .values({ ...noteData, userId })
      .returning();
    return note;
  }

  async updateNote(id: string, noteData: Partial<InsertNote>): Promise<SelectNote | undefined> {
    const [note] = await db
      .update(notes)
      .set({ ...noteData, updatedAt: new Date() })
      .where(eq(notes.id, id))
      .returning();
    return note;
  }

  async deleteNote(id: string): Promise<boolean> {
    const result = await db
      .delete(notes)
      .where(eq(notes.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  // Secrets operations
  async getSecrets(userId: string): Promise<(SelectSecret & { password?: string })[]> {
    const userSecrets = await db
      .select()
      .from(secrets)
      .where(eq(secrets.userId, userId))
      .orderBy(desc(secrets.updatedAt));
    
    // Decrypt passwords for return
    return userSecrets.map(secret => ({
      ...secret,
      password: secret.encryptedPassword ? decrypt(secret.encryptedPassword) : undefined
    }));
  }

  async getSecret(id: string): Promise<(SelectSecret & { password?: string }) | undefined> {
    const [secret] = await db
      .select()
      .from(secrets)
      .where(eq(secrets.id, id));
    
    if (!secret) return undefined;
    
    return {
      ...secret,
      password: secret.encryptedPassword ? decrypt(secret.encryptedPassword) : undefined
    };
  }

  async createSecret(secretData: InsertSecret, userId: string): Promise<SelectSecret> {
    const encryptedPassword = encrypt(secretData.password);
    const { password, ...dataWithoutPassword } = secretData;
    
    const [secret] = await db
      .insert(secrets)
      .values({ 
        ...dataWithoutPassword, 
        encryptedPassword, 
        userId 
      })
      .returning();
    return secret;
  }

  async updateSecret(id: string, secretData: Partial<InsertSecret>): Promise<SelectSecret | undefined> {
    const { password, ...updateData } = secretData;
    const finalUpdateData = { ...updateData, updatedAt: new Date() };
    
    if (password) {
      finalUpdateData.encryptedPassword = encrypt(password);
    }
    
    const [secret] = await db
      .update(secrets)
      .set(finalUpdateData)
      .where(eq(secrets.id, id))
      .returning();
    return secret;
  }

  async deleteSecret(id: string): Promise<boolean> {
    const result = await db
      .delete(secrets)
      .where(eq(secrets.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  // Task operations
  async getTasks(userId: string): Promise<SelectTask[]> {
    return await db
      .select()
      .from(tasks)
      .where(eq(tasks.userId, userId))
      .orderBy(desc(tasks.createdAt));
  }

  async getTask(id: string, userId: string): Promise<SelectTask | undefined> {
    const [task] = await db
      .select()
      .from(tasks)
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId)));
    return task;
  }

  async createTask(task: InsertTask & { userId: string }): Promise<SelectTask> {
    const [newTask] = await db
      .insert(tasks)
      .values({
        ...task,
        updatedAt: new Date(),
      })
      .returning();
    return newTask;
  }

  async updateTask(id: string, updates: Partial<InsertTask>, userId: string): Promise<SelectTask | undefined> {
    const [updatedTask] = await db
      .update(tasks)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
      .returning();
    return updatedTask;
  }

  async deleteTask(id: string, userId: string): Promise<boolean> {
    const result = await db
      .delete(tasks)
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId)));
    return result.rowCount ? result.rowCount > 0 : false;
  }
}

export const storage = new DatabaseStorage();
