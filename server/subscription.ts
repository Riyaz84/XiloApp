import { storage } from "./storage";
import type { UpsertUser } from "@shared/schema";

// Subscription management utilities
export interface SubscriptionPlan {
  id: string;
  name: string;
  price: number;
  features: string[];
}

export const PLANS: Record<string, SubscriptionPlan> = {
  free: {
    id: "free",
    name: "Free Plan",
    price: 0,
    features: [
      "Basic meeting scheduling",
      "Up to 50 clients",
      "Basic calendar integration",
      "Email notifications"
    ]
  },
  pro: {
    id: "pro",
    name: "Pro Plan",
    price: 29,
    features: [
      "Everything in Free",
      "Smart Scheduling",
      "Advanced Client Management", 
      "Enterprise Security",
      "Video Conferencing",
      "Advanced Analytics",
      "Unlimited clients",
      "Priority support"
    ]
  }
};

export async function hasActiveSubscription(userId: string): Promise<boolean> {
  const user = await storage.getUser(userId);
  if (!user) return false;
  
  return user.subscriptionStatus === 'active' && 
         !!user.subscriptionEndDate && 
         new Date(user.subscriptionEndDate) > new Date();
}

export async function getSubscriptionStatus(userId: string): Promise<string> {
  const user = await storage.getUser(userId);
  return user?.subscriptionStatus || 'free';
}

export function hasFeatureAccess(subscriptionStatus: string, feature: string): boolean {
  const proFeatures = [
    'smart_scheduling',
    'advanced_client_management',
    'enterprise_security',
    'video_conferencing',
    'advanced_analytics'
  ];
  
  if (subscriptionStatus === 'active') {
    return true;
  }
  
  // Free plan only has basic features
  return !proFeatures.includes(feature);
}

export async function updateSubscriptionStatus(
  userId: string, 
  status: string, 
  subscriptionId?: string,
  endDate?: Date
): Promise<void> {
  const updates: Partial<UpsertUser> = {
    subscriptionStatus: status,
    subscriptionId,
    subscriptionEndDate: endDate
  };
  await storage.updateUser(userId, updates);
}