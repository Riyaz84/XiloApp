import { useState, useEffect } from "react";
import { onAuthStateChanged, User as FirebaseUser } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { User } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";

// Demo user for testing without Firebase
const DEMO_USER: User = {
  id: "demo-999",
  firebaseUid: "demo-user-uid",
  email: "demo@meetsync.com",
  firstName: "Demo",
  lastName: "User",
  profileImageUrl: null,
  provider: "demo",
  subscriptionStatus: "free",
  subscriptionId: null,
  customerId: null,
  subscriptionEndDate: null,
  createdAt: new Date(),
  updatedAt: new Date()
};

export function useAuth() {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);

  useEffect(() => {
    // Check for demo mode in localStorage
    const demoMode = localStorage.getItem('demo-auth') === 'true';
    if (demoMode) {
      setIsDemoMode(true);
      setUser(DEMO_USER);
      setIsLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setFirebaseUser(firebaseUser);
      
      if (firebaseUser) {
        try {
          // Sync user with backend
          const response = await apiRequest("/api/auth/sync", "POST", {
            firebaseUid: firebaseUser.uid,
            email: firebaseUser.email,
            firstName: firebaseUser.displayName?.split(' ')[0] || null,
            lastName: firebaseUser.displayName?.split(' ').slice(1).join(' ') || null,
            profileImageUrl: firebaseUser.photoURL,
            provider: firebaseUser.providerData[0]?.providerId.includes('google') ? 'google' : 'apple'
          });
          
          const data = await response.json();
          setUser(data.user);
        } catch (error) {
          console.error("Failed to sync user:", error);
          setUser(null);
        }
      } else {
        setUser(null);
      }
      
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signInDemo = () => {
    localStorage.setItem('demo-auth', 'true');
    setIsDemoMode(true);
    setUser(DEMO_USER);
  };

  const signOutDemo = () => {
    localStorage.removeItem('demo-auth');
    setIsDemoMode(false);
    setUser(null);
  };

  return {
    user,
    firebaseUser,
    isLoading,
    isAuthenticated: !!user,
    isDemoMode,
    signInDemo,
    signOutDemo,
  };
}
