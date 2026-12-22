// src/hooks/useNotifications.js
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  requestNotificationPermission, 
  registerPushToken, 
  subscribeToUserNotifications,
  markNotificationRead,
  setupNotificationHandler
} from '../firebase/notificationService';

export const useNotifications = (navigation) => {
  const { currentUser, userData, loading } = useAuth() || { currentUser: null, loading: true };
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let unsubscribeNotifs = null;
    let cleanupHandler = null;

    const initNotifications = async () => {
      if (loading || !currentUser || currentUser.uid === 'guest') return;

      const pushEnabled = userData?.notificationsEnabled !== false;

      if (pushEnabled) {
        const granted = await requestNotificationPermission();
        if (granted) {
          await registerPushToken(currentUser.uid);
        }
      }

      // Setup handler for foreground/tapped notifications
      if (navigation) {
        cleanupHandler = setupNotificationHandler(navigation);
      }

      // Subscribe to user notifications
      unsubscribeNotifs = subscribeToUserNotifications(currentUser.uid, (notifs) => {
        setNotifications(notifs);
        const unread = notifs.filter(n => !n.isRead).length;
        setUnreadCount(unread);
      });
    };

    initNotifications();

    return () => {
      if (unsubscribeNotifs) unsubscribeNotifs();
      if (cleanupHandler) cleanupHandler();
    };
  }, [currentUser, userData, loading, navigation]);

  const markAsRead = async (id) => {
    await markNotificationRead(id);
  };

  const markAllAsRead = async () => {
    const unreadNotifs = notifications.filter(n => !n.isRead);
    await Promise.all(unreadNotifs.map(n => markNotificationRead(n.id)));
  };

  return {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead
  };
};
