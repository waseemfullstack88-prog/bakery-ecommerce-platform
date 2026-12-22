// src/firebase/productService.js
// Service for fetching products, banners, and reviews from Firestore
// Falls back to dummy data when Firebase collections are empty

import { collection, getDocs, query, where, doc, getDoc, limit as fbLimit, orderBy, addDoc } from 'firebase/firestore';
import { db } from './config';

/**
 * Fetch all products from Firestore
 * Falls back to dummy data if collection is empty
 */
export const getAllProducts = async () => {
  try {
    const querySnapshot = await getDocs(collection(db, 'products'));
    if (querySnapshot.empty) {
      return [];
    }
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Error fetching products:', error);
    return [];
  }
};

/**
 * Fetch products filtered by category
 */
export const getProductsByCategory = async (category) => {
  try {
    const q = query(collection(db, 'products'), where('category', '==', category));
    const querySnapshot = await getDocs(q);
    if (querySnapshot.empty) {
      return [];
    }
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Error fetching products by category:', error);
    return [];
  }
};

/**
 * Fetch only featured products
 */
export const getFeaturedProducts = async () => {
  try {
    const q = query(collection(db, 'products'), where('featured', '==', true));
    const querySnapshot = await getDocs(q);
    if (querySnapshot.empty) {
      return [];
    }
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Error fetching featured products:', error);
    return [];
  }
};

/**
 * Fetch a single product by its ID
 */
export const getProductById = async (productId) => {
  try {
    const docRef = doc(db, 'products', productId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() };
    }
    return null;
  } catch (error) {
    console.error('Error fetching product by ID:', error);
    return null;
  }
};

/**
 * Fetch active banners for the homepage slider
 */
export const getBanners = async () => {
  try {
    const q = query(collection(db, 'banners'), where('isActive', '==', true));
    const querySnapshot = await getDocs(q);
    if (querySnapshot.empty) {
      return [];
    }
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Error fetching banners:', error);
    return [];
  }
};

/**
 * Fetch approved reviews with optional limit
 */
export const getReviews = async (limitCount = 5) => {
  try {
    const q = query(
      collection(db, 'reviews'),
      where('isApproved', '==', true),
      fbLimit(limitCount)
    );
    const querySnapshot = await getDocs(q);
    if (querySnapshot.empty) {
      return [];
    }
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Error fetching reviews:', error);
    return [];
  }
};

/**
 * Add a new customer review (Pending Approval)
 */
export const addReview = async (reviewData) => {
  try {
    const newReview = {
      ...reviewData,
      isApproved: false,
      status: 'Pending',
      createdAt: new Date(),
      date: 'Just now',
      userInitials: reviewData.userName ? reviewData.userName.substring(0, 2).toUpperCase() : 'U',
    };
    const docRef = await addDoc(collection(db, 'reviews'), newReview);
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error('Error adding review:', error);
    return { success: false, error };
  }
};

/**
 * Fetch all categories from Firestore
 */
export const getAllCategories = async () => {
  try {
    const querySnapshot = await getDocs(collection(db, 'categories'));
    if (querySnapshot.empty) {
      return [];
    }
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Error fetching categories:', error);
    return [];
  }
};

/**
 * Fetch all quick actions from Firestore
 */
export const getAllQuickActions = async () => {
  try {
    const querySnapshot = await getDocs(collection(db, 'quick_actions'));
    if (querySnapshot.empty) {
      return [];
    }
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error('Error fetching quick actions:', error);
    return [];
  }
};

/**
 * Fetch active image sliders for the home screen gallery
 */
export const getHomeSliders = async () => {
  try {
    // Fetch without orderBy to avoid Firebase Index errors, sort locally
    const querySnapshot = await getDocs(collection(db, 'homeSliders'));
    if (querySnapshot.empty) {
      return [];
    }
    const sliders = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    
    // Sort locally by createdAt descending
    return sliders.sort((a, b) => {
      const timeA = a.createdAt?.seconds || 0;
      const timeB = b.createdAt?.seconds || 0;
      return timeB - timeA;
    });
  } catch (error) {
    console.error('Error fetching home sliders:', error);
    return [];
  }
};
