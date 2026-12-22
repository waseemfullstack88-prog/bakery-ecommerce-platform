// src/firebase/orderService.js
import { collection, doc, addDoc, getDoc, getDocs, updateDoc, query, where, orderBy, onSnapshot, serverTimestamp, increment } from 'firebase/firestore';
import { db } from './config';

// Add doc to 'orders' collection
export const placeOrder = async (orderData) => {
  try {
    const ordersRef = collection(db, 'orders');
    
    const newOrderData = {
      ...orderData,
      status: orderData.status || 'placed',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      isCustom: orderData.isCustom || false
    };

    const docRef = await addDoc(ordersRef, newOrderData);
    
    // Update user's orderCount if it's a registered user
    if (orderData.userId && orderData.userId !== 'guest') {
      const userRef = doc(db, 'users', orderData.userId);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        await updateDoc(userRef, {
          orderCount: increment(1)
        });
      }
    }

    return docRef.id;
  } catch (error) {
    console.error('Error placing order:', error);
    throw new Error('Failed to place order. Please try again.');
  }
};

// Fetch single doc from orders/{orderId}
export const getOrderById = async (orderId) => {
  try {
    const docRef = doc(db, 'orders', orderId);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() };
    } else {
      throw new Error('Order not found');
    }
  } catch (error) {
    console.error('Error fetching order by ID:', error);
    throw new Error('Failed to fetch order details.');
  }
};

// Query orders where userId == param, order by createdAt descending
export const getUserOrders = async (userId) => {
  try {
    const ordersRef = collection(db, 'orders');
    const q = query(
      ordersRef,
      where('userId', '==', userId)
    );
    
    const querySnapshot = await getDocs(q);
    const orders = [];
    querySnapshot.forEach((doc) => {
      orders.push({ id: doc.id, ...doc.data() });
    });
    
    // Sort locally to avoid Firebase composite index requirement
    orders.sort((a, b) => {
      const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : a.createdAt ? new Date(a.createdAt) : new Date(0);
      const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : b.createdAt ? new Date(b.createdAt) : new Date(0);
      return dateB - dateA;
    });
    
    return orders;
  } catch (error) {
    console.error('Error fetching user orders:', error);
    throw new Error('Failed to load your orders.');
  }
};

// Update status field in orders/{orderId}
export const updateOrderStatus = async (orderId, newStatus) => {
  try {
    const docRef = doc(db, 'orders', orderId);
    await updateDoc(docRef, {
      status: newStatus,
      updatedAt: serverTimestamp()
    });
    return true;
  } catch (error) {
    console.error('Error updating order status:', error);
    throw new Error('Failed to update status.');
  }
};

// Real-time listener using onSnapshot
export const subscribeToOrder = (orderId, callback) => {
  try {
    const docRef = doc(db, 'orders', orderId);
    const unsubscribe = onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        callback({ id: docSnap.id, ...docSnap.data() });
      }
    }, (error) => {
      console.error('Error listening to order:', error);
    });
    
    return unsubscribe;
  } catch (error) {
    console.error('Error setting up order subscription:', error);
    throw error;
  }
};

// Cancel order if status === 'placed'
export const cancelOrder = async (orderId) => {
  try {
    const docRef = doc(db, 'orders', orderId);
    const docSnap = await getDoc(docRef);
    
    if (!docSnap.exists()) {
      throw new Error('Order not found');
    }
    
    const orderData = docSnap.data();
    if (orderData.status !== 'placed') {
      throw new Error('Order cannot be cancelled at this stage.');
    }
    
    await updateDoc(docRef, {
      status: 'cancelled',
      updatedAt: serverTimestamp()
    });
    
    return true;
  } catch (error) {
    console.error('Error cancelling order:', error);
    throw new Error(error.message || 'Failed to cancel order.');
  }
};

// Subscribe to all orders for a user in real-time
export const subscribeToUserOrders = (userId, callback) => {
  try {
    const ordersRef = collection(db, 'orders');
    const q = query(
      ordersRef,
      where('userId', '==', userId)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const orders = [];
      snapshot.forEach((doc) => {
        orders.push({ id: doc.id, ...doc.data() });
      });
      callback(orders);
    }, (error) => {
      console.error('Error listening to user orders:', error);
    });
    return unsubscribe;
  } catch (error) {
    console.error('Error setting up user orders subscription:', error);
    throw error;
  }
};
