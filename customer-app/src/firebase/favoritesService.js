import { collection, addDoc, getDocs, deleteDoc, doc, query, where, onSnapshot } from 'firebase/firestore';
import { db } from './config';

/**
 * Add a product to a user's favorites list
 */
export const addToFavorites = async (userId, productId) => {
  if (!userId || userId === 'guest') return null;
  try {
    // Check if already exists first to avoid duplicates
    const favsRef = collection(db, 'favorites');
    const q = query(favsRef, where('userId', '==', userId), where('productId', '==', productId));
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs[0].id; // already favorited
    }

    const docRef = await addDoc(favsRef, {
      userId,
      productId,
      createdAt: new Date()
    });
    return docRef.id;
  } catch (error) {
    console.error('Error adding to favorites:', error);
    throw error;
  }
};

/**
 * Remove a product from a user's favorites list
 */
export const removeFromFavorites = async (userId, productId) => {
  if (!userId || userId === 'guest') return;
  try {
    const favsRef = collection(db, 'favorites');
    const q = query(favsRef, where('userId', '==', userId), where('productId', '==', productId));
    const snap = await getDocs(q);
    for (const docSnap of snap.docs) {
      await deleteDoc(doc(db, 'favorites', docSnap.id));
    }
  } catch (error) {
    console.error('Error removing from favorites:', error);
    throw error;
  }
};

/**
 * Real-time subscription to user's favorites
 */
export const subscribeToUserFavorites = (userId, callback) => {
  if (!userId || userId === 'guest') {
    callback([]);
    return () => {};
  }
  try {
    const favsRef = collection(db, 'favorites');
    const q = query(favsRef, where('userId', '==', userId));
    return onSnapshot(q, (snapshot) => {
      const favorites = [];
      snapshot.forEach((doc) => {
        favorites.push({ id: doc.id, ...doc.data() });
      });
      callback(favorites);
    }, (error) => {
      console.error('Error listening to favorites:', error);
    });
  } catch (error) {
    console.error('Error subscribing to user favorites:', error);
    return () => {};
  }
};
