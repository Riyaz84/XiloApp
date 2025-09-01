import {
  users,
  clients,
  meetings,
  type User,
  type UpsertUser,
  type Client,
  type InsertClient,
  type Meeting,
  type InsertMeeting,
  type MeetingWithClient,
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
}

export const storage = new DatabaseStorage();
