// src/firebase/notificationService.js
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { collection, doc, addDoc, updateDoc, onSnapshot, query, where, orderBy, limit, serverTimestamp, getDocs } from 'firebase/firestore';
import { db } from './config';

let notificationsModule = null;

const getNotificationsModule = async () => {
  if (notificationsModule) return notificationsModule;

  if (!Device.isDevice || Constants.executionEnvironment === 'storeClient') {
    return null;
  }

  try {
    notificationsModule = await import('expo-notifications');
  } catch (error) {
    console.warn('Unable to load expo-notifications:', error?.message || error);
    notificationsModule = null;
  }

  return notificationsModule;
};

export const createNotification = async (userId, title, body, type = 'order', orderId = '') => {
  if (!userId || userId === 'guest') return null;
  try {
    const docRef = await addDoc(collection(db, 'notifications'), {
      userId,
      title,
      body,
      type,
      orderId,
      isRead: false,
      createdAt: serverTimestamp()
    });
    return docRef.id;
  } catch (error) {
    console.error('Error creating notification:', error);
    return null;
  }
};

export const requestNotificationPermission = async () => {
  try {
    if (!Device.isDevice) {
      console.log('Must use a physical device for push notifications');
      return false;
    }

    const Notifications = await getNotificationsModule();
    if (!Notifications) {
      console.log('Push notifications are unavailable in Expo Go or simulator mode.');
      return false;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    return finalStatus === 'granted';
  } catch (error) {
    console.error('Error requesting notification permission:', error);
    return false;
  }
};

export const registerPushToken = async (userId) => {
  try {
    if (!Device.isDevice || Constants.executionEnvironment === 'storeClient') {
      console.log('Skipping push token registration in Expo Go or Simulator.');
      return null;
    }

    const Notifications = await getNotificationsModule();
    if (!Notifications) {
      return null;
    }

    // Get token (passing a dummy projectId to prevent errors in Expo Go without EAS configured)
    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId: 'alizay-baking-dev'
    });
    const token = tokenData.data;

    // Save to Firestore users/{userId}
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, { 
      pushToken: token, 
      tokenUpdatedAt: serverTimestamp() 
    });

    return token;
  } catch (error) {
    console.error('Error registering push token:', error);
    // Don't throw to prevent app crash if token fails
    return null;
  }
};

export const removePushToken = async (userId) => {
  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, { 
      pushToken: null,
      tokenUpdatedAt: serverTimestamp() 
    });
  } catch (error) {
    console.error('Error removing push token:', error);
  }
};

export const subscribeToUserNotifications = (userId, callback) => {
  try {
    const notificationsRef = collection(db, 'notifications');
    
    // Using separate simple equality queries because IN queries or compound queries 
    // might fail or require specific indexes that are missing.
    const qUser = query(notificationsRef, where('userId', '==', userId));
    const qAll = query(notificationsRef, where('userId', '==', 'all'));

    let userNotifs = [];
    let allNotifs = [];

    const updateCallback = () => {
      const combined = [...userNotifs, ...allNotifs];
      
      // Sort locally (newest first)
      combined.sort((a, b) => {
        const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
        const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
        return timeB - timeA;
      });

      // Limit locally to top 50
      callback(combined.slice(0, 50));
    };

    const unsubUser = onSnapshot(qUser, (snapshot) => {
      userNotifs = [];
      snapshot.forEach((doc) => userNotifs.push({ id: doc.id, ...doc.data() }));
      updateCallback();
    });

    const unsubAll = onSnapshot(qAll, (snapshot) => {
      allNotifs = [];
      snapshot.forEach((doc) => allNotifs.push({ id: doc.id, ...doc.data() }));
      updateCallback();
    });

    return () => {
      unsubUser();
      unsubAll();
    };
  } catch (error) {
    console.error('Error subscribing to notifications:', error);
    throw error;
  }
};

export const markNotificationRead = async (notificationId) => {
  try {
    const notifRef = doc(db, 'notifications', notificationId);
    await updateDoc(notifRef, { isRead: true });
  } catch (error) {
    console.error('Error marking notification as read:', error);
  }
};

export const getUnreadCount = async (userId) => {
  try {
    const notificationsRef = collection(db, 'notifications');
    
    // Separate queries to avoid IN combined with == requiring composite index
    const qUser = query(
      notificationsRef,
      where('userId', '==', userId),
      where('isRead', '==', false)
    );
    const qAll = query(
      notificationsRef,
      where('userId', '==', 'all'),
      where('isRead', '==', false)
    );
    
    const [snapUser, snapAll] = await Promise.all([
      getDocs(qUser),
      getDocs(qAll)
    ]);
    
    return snapUser.size + snapAll.size;
  } catch (error) {
    console.error('Error getting unread count:', error);
    return 0;
  }
};

export const setupNotificationHandler = (navigation) => {
  if (!Device.isDevice || Constants.executionEnvironment === 'storeClient') {
    return () => {};
  }

  let subscription = null;

  getNotificationsModule().then((Notifications) => {
    if (!Notifications) return;

    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });

    subscription = Notifications.addNotificationResponseReceivedListener(response => {
      const data = response.notification.request.content.data;

      if (data && navigation) {
        if (data.type === 'order' && data.orderId) {
          navigation.navigate('OrderTrackingScreen', { orderId: data.orderId });
        } else if (data.type === 'chat') {
          navigation.navigate('MessageScreen');
        } else if (data.type === 'promo') {
          navigation.navigate('MainTabs', { screen: 'HomeTab' });
        }
      }
    });
  });

  return () => {
    if (subscription) {
      subscription.remove();
    }
  };
};
