import { useState, useEffect } from "react";
import { onAuthStateChanged, User as FirebaseUser } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { User } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";


export function useAuth() {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {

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
            provider: firebaseUser.providerData[0]?.providerId.includes('google') ? 'google' : 'email'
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


  return {
    user,
    firebaseUser,
    isLoading,
    isAuthenticated: !!user,
  };
}
