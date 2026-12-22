// src/firebase/authService.js
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  sendPasswordResetEmail 
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './config';

/**
 * Register a new user in Firebase Auth and create a Firestore document
 */
export const registerUser = async (email, password, name, phone) => {
  try {
    // 1. Create account in Firebase Auth
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // 2. Save user metadata to Firestore
    await setDoc(doc(db, 'users', user.uid), {
      uid: user.uid,
      name,
      email,
      phone,
      address: '',
      isBlocked: false,
      createdAt: serverTimestamp(),
    });

    return user;
  } catch (error) {
    console.error("Error in registerUser:", error);
    throw error;
  }
};

/**
 * Login user and check if they are blocked
 */
export const loginUser = async (email, password) => {
  try {
    // 1. Sign in
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // 2. Check if user is blocked in Firestore
    const userDoc = await getDoc(doc(db, 'users', user.uid));
    
    if (userDoc.exists()) {
      const data = userDoc.data();
      if (data.isBlocked) {
        // Sign out if blocked
        await signOut(auth);
        throw new Error('Your account has been blocked. Contact support.');
      }
      return { ...user, ...data };
    }
    
    return user;
  } catch (error) {
    console.error("Error in loginUser:", error);
    throw error;
  }
};

/**
 * Logout current user
 */
export const logoutUser = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error("Error in logoutUser:", error);
    throw error;
  }
};

/**
 * Send password reset email
 */
export const resetPassword = async (email) => {
  try {
    await sendPasswordResetEmail(auth, email);
  } catch (error) {
    console.error("Error in resetPassword:", error);
    throw error;
  }
};
