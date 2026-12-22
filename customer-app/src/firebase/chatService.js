import { collection, doc, getDoc, setDoc, addDoc, updateDoc, onSnapshot, query, orderBy, serverTimestamp, increment, writeBatch } from 'firebase/firestore';
import { db, auth } from './config';

// Chat is always between one user and admin
export const getChatId = (userId) => {
  return `chat_${userId}`;
};

export const initializeChat = async (userId, userName) => {
  try {
    const chatId = getChatId(userId);
    const chatRef = doc(db, 'chats', chatId);
    const chatSnap = await getDoc(chatRef);

    if (!chatSnap.exists()) {
      // Create chat document
      await setDoc(chatRef, {
        userId,
        userName,
        createdAt: serverTimestamp(),
        lastMessage: "Welcome 😊 Thank you for your trust. We're here to help you anytime!",
        lastMessageTime: serverTimestamp(),
        adminUnread: 1,
        userUnread: 0,
        isActive: true,
        userTyping: false,
        adminTyping: false
      });

      // Create first message
      const messagesRef = collection(db, `chats/${chatId}/messages`);
      await addDoc(messagesRef, {
        senderId: 'admin',
        senderName: 'Alizay Baking',
        text: "Welcome 😊 Thank you for your trust. We're here to help you anytime!",
        imageUrl: null,
        messageType: 'text',
        timestamp: serverTimestamp(),
        isRead: false
      });
    }
    return chatId;
  } catch (error) {
    console.error('Error initializing chat:', error);
    throw new Error('Failed to initialize chat');
  }
};

export const sendMessage = async (chatId, senderId, senderName, text, imageUrl = null, orderInfo = null) => {
  try {
    const messagesRef = collection(db, `chats/${chatId}/messages`);
    const messageType = imageUrl ? 'image' : orderInfo ? 'order' : 'text';

    const messageDoc = await addDoc(messagesRef, {
      senderId,
      senderName,
      text,
      imageUrl,
      orderInfo,
      messageType,
      timestamp: serverTimestamp(),
      isRead: false
    });

    const chatRef = doc(db, 'chats', chatId);
    await updateDoc(chatRef, {
      lastMessage: imageUrl ? '📷 Image' : orderInfo ? '📦 Order Details' : text,
      lastMessageTime: serverTimestamp(),
      adminUnread: senderId !== 'admin' ? increment(1) : increment(0),
      userUnread: senderId === 'admin' ? increment(1) : increment(0)
    });

    return messageDoc.id;
  } catch (error) {
    console.error('Error sending message:', error);
    throw new Error('Failed to send message');
  }
};

export const subscribeToMessages = (chatId, callback) => {
  try {
    const messagesRef = collection(db, `chats/${chatId}/messages`);
    const q = query(messagesRef, orderBy('timestamp', 'asc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const messages = [];
      snapshot.forEach((doc) => {
        messages.push({ id: doc.id, ...doc.data() });
      });
      callback(messages);
    });

    return unsubscribe;
  } catch (error) {
    console.error('Error subscribing to messages:', error);
    throw error;
  }
};

export const markMessagesAsRead = async (chatId, userId) => {
  try {
    // In a real app we would query for unread messages not from this user
    // However, Firestore Web SDK requires a composite index to query and then update
    // For simplicity without setting up composite indexes, we update the parent doc.
    const chatRef = doc(db, 'chats', chatId);
    if (userId !== 'admin') {
      await updateDoc(chatRef, { userUnread: 0 });
    } else {
      await updateDoc(chatRef, { adminUnread: 0 });
    }
  } catch (error) {
    console.error('Error marking messages as read:', error);
  }
};

export const sendImageMessage = async (chatId, senderId, senderName, imageUri, base64Data = null) => {
  try {
    if (!base64Data) {
      throw new Error("Base64 image data is missing.");
    }
    
    // ALTERNATIVE WAY: Bypass Firebase Storage entirely!
    // Since Expo/React Native is fundamentally crashing when trying to upload binary files,
    // we can use the Base64 string (which is compressed) and just save it directly 
    // into the Firestore message document as the image URL.
    const dataUrl = `data:image/jpeg;base64,${base64Data}`;
    
    // Pass the base64 data URL directly into the chat message
    return await sendMessage(chatId, senderId, senderName, '', dataUrl, null);
  } catch (error) {
    console.error('Error sending image message:', error);
    throw new Error(`Failed to send image: ${error.message || 'Unknown error'}`);
  }
};

export const subscribeToTypingStatus = (chatId, callback) => {
  try {
    const chatRef = doc(db, 'chats', chatId);
    const unsubscribe = onSnapshot(chatRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        callback(data.adminTyping || false);
      }
    });
    return unsubscribe;
  } catch (error) {
    console.error('Error subscribing to typing status:', error);
    throw error;
  }
};

export const setUserTyping = async (chatId, isTyping) => {
  try {
    const chatRef = doc(db, 'chats', chatId);
    await updateDoc(chatRef, { userTyping: isTyping });
  } catch (error) {
    console.error('Error setting typing status:', error);
  }
};
