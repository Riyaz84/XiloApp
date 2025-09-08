import * as admin from 'firebase-admin';

// Initialize Firebase Admin SDK if not already initialized
let isFirebaseNotificationsInitialized = false;
try {
  if (!admin.apps || admin.apps.length === 0) {
    const projectId = process.env.VITE_FIREBASE_PROJECT_ID;
    const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;

    if (!projectId || !privateKey || !clientEmail) {
      console.warn('Firebase credentials missing - notifications disabled');
      isFirebaseNotificationsInitialized = false;
    } else {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: projectId,
          privateKey: privateKey,
          clientEmail: clientEmail,
        } as admin.ServiceAccount),
        projectId: projectId,
      });
      console.log('Firebase Admin SDK initialized for notifications');
      isFirebaseNotificationsInitialized = true;
    }
  } else {
    isFirebaseNotificationsInitialized = true;
  }
} catch (error) {
  console.warn('Firebase Admin SDK initialization failed:', error);
  isFirebaseNotificationsInitialized = false;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'meeting_reminder' | 'meeting_confirmation' | 'system' | 'email';
  timestamp: Date;
  read: boolean;
  data?: any;
}

// Get notifications for a specific user
export async function getUserNotifications(userId: string): Promise<Notification[]> {
  try {
    if (!isFirebaseNotificationsInitialized || !admin.apps || admin.apps.length === 0) {
      console.warn('Firebase not initialized - returning empty notifications');
      return [];
    }

    const db = admin.firestore();
    const snapshot = await db.collection('notifications')
      .where('userId', '==', userId)
      .orderBy('timestamp', 'desc')
      .limit(50)
      .get();

    const notifications: Notification[] = [];
    snapshot.forEach(doc => {
      const data = doc.data();
      notifications.push({
        id: doc.id,
        userId: data.userId,
        title: data.title || data.subject || 'Notification',
        message: data.message || data.text || 'You have a new notification',
        type: data.type || 'system',
        timestamp: data.timestamp?.toDate() || new Date(),
        read: data.read || false,
        data: data.data || {}
      });
    });

    return notifications;
  } catch (error) {
    console.error('Error fetching user notifications:', error);
    return [];
  }
}

// Create a new notification
export async function createNotification(notification: Omit<Notification, 'id' | 'timestamp'>): Promise<boolean> {
  try {
    if (!isFirebaseNotificationsInitialized || !admin.apps || admin.apps.length === 0) {
      console.warn('Firebase not initialized - logging notification instead');
      console.log('📢 Notification:', notification);
      return true;
    }

    const db = admin.firestore();
    await db.collection('notifications').add({
      ...notification,
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });

    // Also try to send as FCM push notification
    try {
      const message = {
        notification: {
          title: notification.title,
          body: notification.message,
        },
        data: {
          type: notification.type,
          userId: notification.userId,
          ...notification.data
        },
        topic: `user_${notification.userId}`, // Send to specific user topic
      };

      const response = await admin.messaging().send(message);
      console.log(`Push notification sent to user ${notification.userId}: ${response}`);
    } catch (fcmError) {
      console.warn('FCM push notification failed:', fcmError);
      // Don't fail the whole operation if FCM fails
    }

    return true;
  } catch (error) {
    console.error('Error creating notification:', error);
    return false;
  }
}

// Mark notification as read
export async function markNotificationAsRead(notificationId: string): Promise<boolean> {
  try {
    if (!isFirebaseNotificationsInitialized || !admin.apps || admin.apps.length === 0) {
      console.warn('Firebase not initialized');
      return false;
    }

    const db = admin.firestore();
    await db.collection('notifications').doc(notificationId).update({
      read: true,
      readAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return true;
  } catch (error) {
    console.error('Error marking notification as read:', error);
    return false;
  }
}

// Mark all notifications as read for a user
export async function markAllNotificationsAsRead(userId: string): Promise<boolean> {
  try {
    if (!isFirebaseNotificationsInitialized || !admin.apps || admin.apps.length === 0) {
      console.warn('Firebase not initialized');
      return false;
    }

    const db = admin.firestore();
    const batch = db.batch();
    
    const snapshot = await db.collection('notifications')
      .where('userId', '==', userId)
      .where('read', '==', false)
      .get();

    snapshot.forEach(doc => {
      batch.update(doc.ref, {
        read: true,
        readAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    });

    await batch.commit();
    return true;
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    return false;
  }
}

// Delete old notifications (cleanup function)
export async function deleteOldNotifications(daysOld: number = 30): Promise<boolean> {
  try {
    if (!isFirebaseNotificationsInitialized || !admin.apps || admin.apps.length === 0) {
      return false;
    }

    const db = admin.firestore();
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const snapshot = await db.collection('notifications')
      .where('timestamp', '<', cutoffDate)
      .limit(500)
      .get();

    const batch = db.batch();
    snapshot.forEach(doc => {
      batch.delete(doc.ref);
    });

    await batch.commit();
    console.log(`Deleted ${snapshot.size} old notifications`);
    return true;
  } catch (error) {
    console.error('Error deleting old notifications:', error);
    return false;
  }
}