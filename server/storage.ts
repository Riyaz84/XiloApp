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
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<UpsertUser>): Promise<User | undefined>;
  
  // Client operations
  getClients(userId: string): Promise<Client[]>;
  getClient(id: string, userId: string): Promise<Client | undefined>;
  createClient(client: InsertClient, userId: string): Promise<Client>;
  updateClient(id: string, client: Partial<InsertClient>, userId: string): Promise<Client | undefined>;
  deleteClient(id: string, userId: string): Promise<boolean>;
  
  // Meeting operations
  getMeetings(userId: string): Promise<MeetingWithClient[]>;
  getMeetingsByDateRange(userId: string, startDate: string, endDate: string): Promise<MeetingWithClient[]>;
  getMeeting(id: string, userId: string): Promise<MeetingWithClient | undefined>;
  createMeeting(meeting: InsertMeeting, userId: string): Promise<Meeting>;
  updateMeeting(id: string, meeting: Partial<InsertMeeting>, userId: string): Promise<Meeting | undefined>;
  deleteMeeting(id: string, userId: string): Promise<boolean>;
  
  // Analytics
  getMeetingStats(userId: string): Promise<{
    todayCount: number;
    weekCount: number;
    totalClients: number;
    completedMeetings: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  // User operations (mandatory for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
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
  async getClients(userId: string): Promise<Client[]> {
    return await db
      .select()
      .from(clients)
      .where(eq(clients.userId, userId))
      .orderBy(desc(clients.createdAt));
  }

  async getClient(id: string, userId: string): Promise<Client | undefined> {
    const [client] = await db
      .select()
      .from(clients)
      .where(and(eq(clients.id, id), eq(clients.userId, userId)));
    return client;
  }

  async createClient(client: InsertClient, userId: string): Promise<Client> {
    const [newClient] = await db
      .insert(clients)
      .values({ ...client, userId })
      .returning();
    return newClient;
  }

  async updateClient(id: string, client: Partial<InsertClient>, userId: string): Promise<Client | undefined> {
    const [updatedClient] = await db
      .update(clients)
      .set({ ...client, updatedAt: new Date() })
      .where(and(eq(clients.id, id), eq(clients.userId, userId)))
      .returning();
    return updatedClient;
  }

  async deleteClient(id: string, userId: string): Promise<boolean> {
    const result = await db
      .delete(clients)
      .where(and(eq(clients.id, id), eq(clients.userId, userId)));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  // Meeting operations
  async getMeetings(userId: string): Promise<MeetingWithClient[]> {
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
      .where(eq(meetings.userId, userId))
      .orderBy(desc(meetings.date), desc(meetings.time));
  }

  async getMeetingsByDateRange(userId: string, startDate: string, endDate: string): Promise<MeetingWithClient[]> {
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
          eq(meetings.userId, userId),
          gte(meetings.date, startDate),
          lte(meetings.date, endDate)
        )
      )
      .orderBy(meetings.date, meetings.time);
  }

  async getMeeting(id: string, userId: string): Promise<MeetingWithClient | undefined> {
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
      .where(and(eq(meetings.id, id), eq(meetings.userId, userId)));
    return meeting;
  }

  async createMeeting(meeting: InsertMeeting, userId: string): Promise<Meeting> {
    const [newMeeting] = await db
      .insert(meetings)
      .values({ ...meeting, userId })
      .returning();
    return newMeeting;
  }

  async updateMeeting(id: string, meeting: Partial<InsertMeeting>, userId: string): Promise<Meeting | undefined> {
    const [updatedMeeting] = await db
      .update(meetings)
      .set({ ...meeting, updatedAt: new Date() })
      .where(and(eq(meetings.id, id), eq(meetings.userId, userId)))
      .returning();
    return updatedMeeting;
  }

  async deleteMeeting(id: string, userId: string): Promise<boolean> {
    const result = await db
      .delete(meetings)
      .where(and(eq(meetings.id, id), eq(meetings.userId, userId)));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  // Analytics
  async getMeetingStats(userId: string): Promise<{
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
      .where(and(eq(meetings.userId, userId), eq(meetings.date, today)));

    const [weekMeetings] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(meetings)
      .where(and(eq(meetings.userId, userId), gte(meetings.date, weekStart)));

    const [totalClientsResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(clients)
      .where(eq(clients.userId, userId));

    const [completedMeetingsResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(meetings)
      .where(and(eq(meetings.userId, userId), eq(meetings.status, 'completed')));

    return {
      todayCount: todayMeetings?.count || 0,
      weekCount: weekMeetings?.count || 0,
      totalClients: totalClientsResult?.count || 0,
      completedMeetings: completedMeetingsResult?.count || 0,
    };
  }
}

export const storage = new DatabaseStorage();
