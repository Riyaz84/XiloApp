import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  date,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table for Firebase authentication
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  firebaseUid: varchar("firebase_uid").unique(),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  displayName: varchar("display_name"), // Full display name from SSO
  title: varchar("title"), // Job title/position (e.g., "Founder & CEO")
  profileImageUrl: varchar("profile_image_url"),
  provider: varchar("provider"), // 'google', 'apple', 'email'
  providerId: varchar("provider_id"), // Specific provider ID (google.com, facebook.com, etc.)
  // Enhanced profile information from SSO
  emailVerified: integer("email_verified").default(0), // 0 = false, 1 = true
  phoneNumber: varchar("phone_number"),
  locale: varchar("locale"), // User's preferred language/locale
  timezone: varchar("timezone"), // User's timezone
  lastSignInTime: timestamp("last_sign_in_time"),
  accountCreationTime: timestamp("account_creation_time"),
  isAnonymous: integer("is_anonymous").default(0), // 0 = false, 1 = true
  // Subscription and billing
  subscriptionStatus: varchar("subscription_status").default("free"), // 'free', 'active', 'cancelled', 'past_due'
  subscriptionId: varchar("subscription_id"),
  customerId: varchar("customer_id"),
  subscriptionEndDate: timestamp("subscription_end_date"),
  // Stripe-specific billing
  stripeCustomerId: varchar("stripe_customer_id"),
  stripeSubscriptionId: varchar("stripe_subscription_id"),
  // AI Settings
  openaiApiKey: varchar("openai_api_key"), // User's personal OpenAI API key
  aiModel: varchar("ai_model").default("gpt-3.5-turbo"), // 'gpt-3.5-turbo' (free tier) or 'gpt-4' (pro)
  aiEnabled: integer("ai_enabled").default(1), // 0 = disabled, 1 = enabled
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const clients = pgTable("clients", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  email: varchar("email"),
  phone: varchar("phone"),
  company: varchar("company"),
  position: varchar("position"),
  notes: text("notes"),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const deals = pgTable("deals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title").notNull(),
  clientName: varchar("client_name").notNull(),
  value: integer("value").notNull(),
  stage: varchar("stage").notNull(), // prospecting, qualification, proposal, negotiation, closed-won, closed-lost
  probability: integer("probability").notNull(),
  expectedCloseDate: varchar("expected_close_date").notNull(),
  lastActivity: varchar("last_activity").default(sql`CURRENT_DATE::text`),
  notes: text("notes"),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const meetings = pgTable("meetings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title").notNull(),
  description: text("description"),
  type: varchar("type").notNull(), // 'strategy_review', 'product_demo', 'investment_discussion', etc.
  status: varchar("status").notNull().default("scheduled"), // 'scheduled', 'confirmed', 'completed', 'cancelled', 'rescheduled'
  date: date("date").notNull(),
  time: varchar("time").notNull(),
  duration: integer("duration").default(60), // in minutes
  location: text("location"),
  notes: text("notes"),
  followUpNotes: text("follow_up_notes"),
  isVideoCall: integer("is_video_call").default(0), // 0 = false, 1 = true
  videoCallRoomId: varchar("video_call_room_id"),
  videoCallPin: varchar("video_call_pin"), // 4-6 digit pin code for secure access
  // AI Features
  transcript: text("transcript"), // Full meeting transcript
  aiSummary: text("ai_summary"), // AI-generated summary
  keyPoints: jsonb("key_points"), // Array of key discussion points
  actionItems: jsonb("action_items"), // Array of action items
  sentiment: varchar("sentiment"), // 'positive', 'neutral', 'negative'
  speakingTime: jsonb("speaking_time"), // Object with speaker time breakdown
  engagementScore: integer("engagement_score"), // 1-100 engagement rating
  recordingUrl: varchar("recording_url"), // URL to meeting recording
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  clientId: varchar("client_id").notNull().references(() => clients.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// New tables for advanced features
export const emailThreads = pgTable("email_threads", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  subject: varchar("subject").notNull(),
  participants: jsonb("participants").notNull(), // Array of email addresses
  messages: jsonb("messages").notNull(), // Array of email messages
  aiSummary: text("ai_summary"), // AI-generated thread summary
  keyDecisions: jsonb("key_decisions"), // Important decisions made
  nextSteps: jsonb("next_steps"), // Follow-up actions
  relatedMeetingId: varchar("related_meeting_id").references(() => meetings.id),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const meetingRecommendations = pgTable("meeting_recommendations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  meetingId: varchar("meeting_id").notNull().references(() => meetings.id, { onDelete: "cascade" }),
  type: varchar("type").notNull(), // 'preparation', 'follow_up', 'scheduling', 'improvement'
  title: varchar("title").notNull(),
  description: text("description").notNull(),
  priority: varchar("priority").notNull().default("medium"), // 'low', 'medium', 'high'
  status: varchar("status").notNull().default("pending"), // 'pending', 'completed', 'dismissed'
  aiGenerated: integer("ai_generated").default(1), // 0 = false, 1 = true
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const searchIndex = pgTable("search_index", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  contentType: varchar("content_type").notNull(), // 'meeting', 'client', 'email', 'note'
  contentId: varchar("content_id").notNull(), // ID of the related content
  title: varchar("title").notNull(),
  content: text("content").notNull(), // Searchable text content
  keywords: jsonb("keywords"), // Extracted keywords for better search
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const meetingChecklists = pgTable("meeting_checklists", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  meetingId: varchar("meeting_id").notNull().references(() => meetings.id, { onDelete: "cascade" }),
  title: varchar("title").notNull(),
  items: jsonb("items").notNull(), // Array of checklist items with completion status
  isTemplate: integer("is_template").default(0), // 0 = false, 1 = true
  templateType: varchar("template_type"), // 'strategy_review', 'product_demo', etc.
  aiGenerated: integer("ai_generated").default(1), // 0 = false, 1 = true
  completionPercentage: integer("completion_percentage").default(0),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Sentiment analysis tracking table
export const sentimentAnalysis = pgTable("sentiment_analysis", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  meetingId: varchar("meeting_id").notNull().references(() => meetings.id, { onDelete: "cascade" }),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
  sentimentScore: integer("sentiment_score").notNull(), // -5 to +5 range
  sentimentLabel: varchar("sentiment_label").notNull(), // 'positive', 'neutral', 'negative'
  confidence: integer("confidence").notNull(), // 0-100 confidence level
  textSample: text("text_sample"), // Sample text that was analyzed
  topics: jsonb("topics"), // Extracted topics from the text
  emotions: jsonb("emotions"), // Detailed emotion breakdown
  platform: varchar("platform"), // 'google-meet', 'teams', 'zoom', 'in-app'
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
});

// Meeting platform tracking table
export const meetingPlatformEvents = pgTable("meeting_platform_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  externalMeetingId: varchar("external_meeting_id").notNull(),
  platform: varchar("platform").notNull(), // 'google-meet', 'teams', 'zoom'
  eventType: varchar("event_type").notNull(), // 'started', 'ended', 'participant_joined', etc.
  eventData: jsonb("event_data"), // Raw event data from platform
  meetingId: varchar("meeting_id").references(() => meetings.id),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
});

// Documents table for file uploads
export const documents = pgTable("documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  originalName: varchar("original_name").notNull(),
  mimeType: varchar("mime_type").notNull(),
  size: integer("size").notNull(), // File size in bytes
  url: varchar("url").notNull(), // File storage URL or path
  type: varchar("type").notNull(), // 'document', 'image', 'pdf', 'other'
  description: text("description"),
  tags: jsonb("tags"), // Array of tags for categorization
  isPublic: integer("is_public").default(0), // 0 = private, 1 = public
  uploadedBy: varchar("uploaded_by").notNull().references(() => users.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  clients: many(clients),
  meetings: many(meetings),
  emailThreads: many(emailThreads),
  recommendations: many(meetingRecommendations),
  searchIndex: many(searchIndex),
  checklists: many(meetingChecklists),
  sentimentAnalysis: many(sentimentAnalysis),
  platformEvents: many(meetingPlatformEvents),
  documents: many(documents),
  notes: many(notes),
  secrets: many(secrets),
}));

export const clientsRelations = relations(clients, ({ one, many }) => ({
  user: one(users, {
    fields: [clients.userId],
    references: [users.id],
  }),
  meetings: many(meetings),
}));

export const meetingsRelations = relations(meetings, ({ one, many }) => ({
  user: one(users, {
    fields: [meetings.userId],
    references: [users.id],
  }),
  client: one(clients, {
    fields: [meetings.clientId],
    references: [clients.id],
  }),
  recommendations: many(meetingRecommendations),
  checklists: many(meetingChecklists),
}));

export const emailThreadsRelations = relations(emailThreads, ({ one }) => ({
  user: one(users, {
    fields: [emailThreads.userId],
    references: [users.id],
  }),
  relatedMeeting: one(meetings, {
    fields: [emailThreads.relatedMeetingId],
    references: [meetings.id],
  }),
}));

export const meetingRecommendationsRelations = relations(meetingRecommendations, ({ one }) => ({
  user: one(users, {
    fields: [meetingRecommendations.userId],
    references: [users.id],
  }),
  meeting: one(meetings, {
    fields: [meetingRecommendations.meetingId],
    references: [meetings.id],
  }),
}));

export const searchIndexRelations = relations(searchIndex, ({ one }) => ({
  user: one(users, {
    fields: [searchIndex.userId],
    references: [users.id],
  }),
}));

export const meetingChecklistsRelations = relations(meetingChecklists, ({ one }) => ({
  user: one(users, {
    fields: [meetingChecklists.userId],
    references: [users.id],
  }),
  meeting: one(meetings, {
    fields: [meetingChecklists.meetingId],
    references: [meetings.id],
  }),
}));

export const sentimentAnalysisRelations = relations(sentimentAnalysis, ({ one }) => ({
  user: one(users, {
    fields: [sentimentAnalysis.userId],
    references: [users.id],
  }),
  meeting: one(meetings, {
    fields: [sentimentAnalysis.meetingId],
    references: [meetings.id],
  }),
}));

export const meetingPlatformEventsRelations = relations(meetingPlatformEvents, ({ one }) => ({
  user: one(users, {
    fields: [meetingPlatformEvents.userId],
    references: [users.id],
  }),
  meeting: one(meetings, {
    fields: [meetingPlatformEvents.meetingId],
    references: [meetings.id],
  }),
}));

export const documentsRelations = relations(documents, ({ one }) => ({
  user: one(users, {
    fields: [documents.userId],
    references: [users.id],
  }),
  uploadedByUser: one(users, {
    fields: [documents.uploadedBy],
    references: [users.id],
  }),
}));

// Insert schemas
export const insertClientSchema = createInsertSchema(clients).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

export const insertMeetingSchema = createInsertSchema(meetings).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  clientId: z.string().min(1, "Please select a client"),
});

export const insertEmailThreadSchema = createInsertSchema(emailThreads).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

export const insertMeetingRecommendationSchema = createInsertSchema(meetingRecommendations).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSearchIndexSchema = createInsertSchema(searchIndex).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

export const insertMeetingChecklistSchema = createInsertSchema(meetingChecklists).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertDocumentSchema = createInsertSchema(documents).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertDealSchema = createInsertSchema(deals).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

export type InsertClient = z.infer<typeof insertClientSchema>;
export type Client = typeof clients.$inferSelect;

export type InsertDeal = z.infer<typeof insertDealSchema>;
export type Deal = typeof deals.$inferSelect;

export type InsertMeeting = z.infer<typeof insertMeetingSchema>;
export type Meeting = typeof meetings.$inferSelect;

export type InsertEmailThread = z.infer<typeof insertEmailThreadSchema>;
export type EmailThread = typeof emailThreads.$inferSelect;

export type InsertMeetingRecommendation = z.infer<typeof insertMeetingRecommendationSchema>;
export type MeetingRecommendation = typeof meetingRecommendations.$inferSelect;

export type InsertSearchIndex = z.infer<typeof insertSearchIndexSchema>;
export type SearchIndex = typeof searchIndex.$inferSelect;

export type InsertMeetingChecklist = z.infer<typeof insertMeetingChecklistSchema>;
export type MeetingChecklist = typeof meetingChecklists.$inferSelect;

export type InsertDocument = z.infer<typeof insertDocumentSchema>;
export type Document = typeof documents.$inferSelect;

// DID Numbers table for phone number management
export const didNumbers = pgTable("did_numbers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  phoneNumber: varchar("phone_number").notNull().unique(),
  countryCode: varchar("country_code").notNull(),
  areaCode: varchar("area_code"),
  provider: varchar("provider").notNull().default("didx"),
  didxId: varchar("didx_id"), // DIDx.net ID for the number
  sipDestination: varchar("sip_destination"), // Asterisk SIP configuration
  monthlyPrice: integer("monthly_price").notNull().default(0), // in cents
  setupFee: integer("setup_fee").notNull().default(0), // in cents
  isActive: integer("is_active").notNull().default(1),
  purchaseDate: timestamp("purchase_date").defaultNow(),
  expiryDate: timestamp("expiry_date"),
  features: jsonb("features"), // SMS, Voice, Fax capabilities array
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Call Logs table for tracking all calls
export const callLogs = pgTable("call_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  didNumberId: varchar("did_number_id").references(() => didNumbers.id, { onDelete: "cascade" }),
  direction: varchar("direction").notNull(), // "inbound", "outbound"
  fromNumber: varchar("from_number").notNull(),
  toNumber: varchar("to_number").notNull(),
  duration: integer("duration").notNull().default(0), // in seconds
  status: varchar("status").notNull().default("completed"), // "completed", "failed", "busy", "no-answer"
  cost: integer("cost").notNull().default(0), // in cents
  recordingUrl: varchar("recording_url"),
  callId: varchar("call_id"), // Asterisk call ID
  startTime: timestamp("start_time").defaultNow(),
  endTime: timestamp("end_time"),
  createdAt: timestamp("created_at").defaultNow(),
});

// SMS Messages table for text messaging
export const smsMessages = pgTable("sms_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  didNumberId: varchar("did_number_id").references(() => didNumbers.id, { onDelete: "cascade" }),
  direction: varchar("direction").notNull(), // "inbound", "outbound"
  fromNumber: varchar("from_number").notNull(),
  toNumber: varchar("to_number").notNull(),
  message: text("message").notNull(),
  status: varchar("status").notNull().default("sent"), // "sent", "delivered", "failed", "pending"
  cost: integer("cost").notNull().default(0), // in cents
  messageId: varchar("message_id"), // Provider message ID
  sentAt: timestamp("sent_at").defaultNow(),
  deliveredAt: timestamp("delivered_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Asterisk Configuration table
export const asteriskConfigs = pgTable("asterisk_configs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  serverHost: varchar("server_host").notNull(),
  serverPort: integer("server_port").notNull().default(5060),
  username: varchar("username").notNull(),
  password: varchar("password").notNull(),
  context: varchar("context").notNull().default("default"),
  isActive: integer("is_active").notNull().default(1),
  lastConnected: timestamp("last_connected"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Insert schemas for new tables
export const insertDidNumberSchema = createInsertSchema(didNumbers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCallLogSchema = createInsertSchema(callLogs).omit({
  id: true,
  createdAt: true,
});

export const insertSmsMessageSchema = createInsertSchema(smsMessages).omit({
  id: true,
  createdAt: true,
});

export const insertAsteriskConfigSchema = createInsertSchema(asteriskConfigs).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Task management table for agile development 
export const tasks = pgTable("tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title").notNull(),
  description: text("description"),
  type: varchar("type").notNull().default("task"), // 'user_story', 'epic', 'bug', 'task', 'spike'
  priority: varchar("priority").notNull().default("medium"), // 'low', 'medium', 'high', 'critical'
  status: varchar("status").notNull().default("backlog"), // 'backlog', 'todo', 'in_progress', 'review', 'done'
  storyPoints: integer("story_points"),
  assignee: varchar("assignee"),
  sprint: varchar("sprint"),
  acceptanceCriteria: text("acceptance_criteria"),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Contact Form table for assistance requests
export const contactForms = pgTable("contact_forms", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  email: varchar("email").notNull(),
  subject: varchar("subject").notNull(),
  message: text("message").notNull(),
  phone: varchar("phone"), // Optional phone number
  company: varchar("company"), // Optional company name
  assistanceType: varchar("assistance_type").notNull(), // 'technical', 'sales', 'general', 'billing'
  priority: varchar("priority").notNull().default("medium"), // 'low', 'medium', 'high', 'urgent'
  status: varchar("status").notNull().default("new"), // 'new', 'in_progress', 'resolved', 'closed'
  ipAddress: varchar("ip_address"), // For security/tracking
  userAgent: varchar("user_agent"), // Browser info
  captchaVerified: integer("captcha_verified").notNull().default(0), // 0 = false, 1 = true
  userId: varchar("user_id").references(() => users.id, { onDelete: "set null" }), // Optional - for authenticated users
  assignedTo: varchar("assigned_to").references(() => users.id, { onDelete: "set null" }), // Optional - support team member
  resolvedAt: timestamp("resolved_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertTaskSchema = createInsertSchema(tasks).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

export const insertContactFormSchema = createInsertSchema(contactForms).omit({
  id: true,
  userId: true,
  assignedTo: true,
  resolvedAt: true,
  createdAt: true,
  updatedAt: true,
  ipAddress: true,
  userAgent: true,
  captchaVerified: true,
  status: true,
});

// Types for new tables
export type InsertTask = z.infer<typeof insertTaskSchema>;
export type SelectTask = typeof tasks.$inferSelect;

export type InsertDidNumber = z.infer<typeof insertDidNumberSchema>;
export type SelectDidNumber = typeof didNumbers.$inferSelect;

export type InsertCallLog = z.infer<typeof insertCallLogSchema>;
export type SelectCallLog = typeof callLogs.$inferSelect;

export type InsertSmsMessage = z.infer<typeof insertSmsMessageSchema>;
export type SelectSmsMessage = typeof smsMessages.$inferSelect;

export type InsertAsteriskConfig = z.infer<typeof insertAsteriskConfigSchema>;
export type SelectAsteriskConfig = typeof asteriskConfigs.$inferSelect;

// Contact Form types
export type InsertContactForm = z.infer<typeof insertContactFormSchema>;
export type SelectContactForm = typeof contactForms.$inferSelect;

// Notes table for user note-taking
export const notes = pgTable("notes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title").notNull(),
  content: text("content").notNull(),
  tags: jsonb("tags"), // Array of tags for categorization
  color: varchar("color").default("#ffffff"), // Card background color
  isPinned: integer("is_pinned").default(0), // 0 = false, 1 = true
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Secrets table for encrypted username/password storage
export const secrets = pgTable("secrets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title").notNull(), // Site name or description
  website: varchar("website"), // Optional website URL
  username: varchar("username"), // Can be email or username
  encryptedPassword: text("encrypted_password").notNull(), // Encrypted password
  notes: text("notes"), // Additional notes
  category: varchar("category").default("general"), // 'general', 'work', 'personal', etc.
  tags: jsonb("tags"), // Array of tags for organization
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Insert schemas for new tables
export const insertNoteSchema = createInsertSchema(notes).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSecretSchema = createInsertSchema(secrets).omit({
  id: true,
  userId: true,
  encryptedPassword: true, // Will be handled separately for encryption
  createdAt: true,
  updatedAt: true,
}).extend({
  password: z.string().min(1), // Raw password that will be encrypted
});

// Relations for new tables
export const notesRelations = relations(notes, ({ one }) => ({
  user: one(users, {
    fields: [notes.userId],
    references: [users.id],
  }),
}));

export const secretsRelations = relations(secrets, ({ one }) => ({
  user: one(users, {
    fields: [secrets.userId],
    references: [users.id],
  }),
}));

// Task relations
export const tasksRelations = relations(tasks, ({ one }) => ({
  user: one(users, {
    fields: [tasks.userId],
    references: [users.id],
  }),
}));

// Update users relations to include notes, secrets, and dashboard stats
export const updatedUsersRelations = relations(users, ({ many }) => ({
  clients: many(clients),
  meetings: many(meetings),
  emailThreads: many(emailThreads),
  recommendations: many(meetingRecommendations),
  searchIndex: many(searchIndex),
  checklists: many(meetingChecklists),
  sentimentAnalysis: many(sentimentAnalysis),
  platformEvents: many(meetingPlatformEvents),
  documents: many(documents),
  notes: many(notes),
  secrets: many(secrets),
  tasks: many(tasks),
  dashboardStats: many(dashboardStats),
}));

// Types for new tables
export type InsertNote = z.infer<typeof insertNoteSchema>;
export type SelectNote = typeof notes.$inferSelect;

export type InsertSecret = z.infer<typeof insertSecretSchema>;
export type SelectSecret = typeof secrets.$inferSelect;

// Meeting with client data
export type MeetingWithClient = Meeting & {
  client: Client;
};

// Dashboard Stats table for adjustable statistics
export const dashboardStats = pgTable("dashboard_stats", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  todayCount: integer("today_count").default(0),
  totalClients: integer("total_clients").default(0),
  weekCount: integer("week_count").default(0),
  completedMeetings: integer("completed_meetings").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Dashboard stats relations
export const dashboardStatsRelations = relations(dashboardStats, ({ one }) => ({
  user: one(users, {
    fields: [dashboardStats.userId],
    references: [users.id],
  }),
}));

export const insertDashboardStatsSchema = createInsertSchema(dashboardStats);
export const selectDashboardStatsSchema = createSelectSchema(dashboardStats);
export type DashboardStats = z.infer<typeof selectDashboardStatsSchema>;
export type InsertDashboardStats = z.infer<typeof insertDashboardStatsSchema>;