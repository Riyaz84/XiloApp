import { User } from "@shared/schema";

export function useAuth() {
  // Mock user for demo purposes since authentication is removed
  const user: User = {
    id: 'demo-user',
    email: 'demo@example.com',
    firstName: 'Demo',
    lastName: 'User',
    profileImageUrl: null,
    subscriptionStatus: 'free',
    subscriptionId: null,
    customerId: null,
    subscriptionEndDate: null,
    createdAt: new Date(),
    updatedAt: new Date()
  };

  return {
    user,
    isLoading: false,
    isAuthenticated: true,
  };
}
