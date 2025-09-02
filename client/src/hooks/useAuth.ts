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
          // Extract comprehensive profile data from Firebase User
          const primaryProvider = firebaseUser.providerData[0];
          const displayNameParts = firebaseUser.displayName?.split(' ') || [];
          
          // Determine provider type from the actual provider data
          let providerType = 'email';
          let providerId = 'password';
          
          if (primaryProvider) {
            providerId = primaryProvider.providerId;
            if (providerId.includes('google')) providerType = 'google';
            else if (providerId.includes('apple')) providerType = 'apple';
            else if (providerId.includes('facebook')) providerType = 'facebook';
            else if (providerId.includes('twitter')) providerType = 'twitter';
          }

          // Sync user with backend including comprehensive profile data
          const response = await apiRequest("POST", "/api/auth/sync", {
            // Basic Firebase data
            firebaseUid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName,
            firstName: displayNameParts[0] || null,
            lastName: displayNameParts.slice(1).join(' ') || null,
            profileImageUrl: firebaseUser.photoURL,
            
            // Provider information
            provider: providerType,
            providerId: providerId,
            
            // Enhanced profile data
            emailVerified: firebaseUser.emailVerified ? 1 : 0,
            phoneNumber: firebaseUser.phoneNumber,
            isAnonymous: firebaseUser.isAnonymous ? 1 : 0,
            
            // Metadata timestamps
            lastSignInTime: firebaseUser.metadata.lastSignInTime ? new Date(firebaseUser.metadata.lastSignInTime).toISOString() : null,
            accountCreationTime: firebaseUser.metadata.creationTime ? new Date(firebaseUser.metadata.creationTime).toISOString() : null,
            
            // Try to detect timezone and locale from browser if available
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || null,
            locale: navigator.language || null,
          });
          
          const data = await response.json();
          setUser(data.user);
          
          // Redirect to dashboard after successful authentication if we're on the homepage
          if (window.location.pathname === '/') {
            window.location.href = '/dashboard';
          }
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
