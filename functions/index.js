const functions = require('firebase-functions');
const admin = require('firebase-admin');

admin.initializeApp();

/**
 * Helper to send messages via Expo Push API
 */
async function sendExpoPushMessages(messages) {
  if (!messages || messages.length === 0) return;

  // Expo API allows a maximum of 100 messages per request
  const chunks = [];
  for (let i = 0; i < messages.length; i += 100) {
    chunks.push(messages.slice(i, i + 100));
  }

  for (const chunk of chunks) {
    try {
      const response = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Accept-encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(chunk),
      });
      
      const data = await response.json();
      console.log('Expo Push API response:', data);
    } catch (error) {
      console.error('Error sending Expo push messages:', error);
    }
  }
}

/**
 * Triggered when an order status is updated.
 * Sends a push notification to the user if the order goes 'out_for_delivery' or 'delivered'.
 */
exports.onOrderStatusChanged = functions.firestore
  .document('orders/{orderId}')
  .onUpdate(async (change, context) => {
    const newData = change.after.data();
    const previousData = change.before.data();

    // Only proceed if the status actually changed
    if (newData.status === previousData.status) {
      return null;
    }

    const status = newData.status;
    const userId = newData.userId;
    const orderId = context.params.orderId;

    if (!userId) {
      console.log('No userId attached to order, skipping notification.');
      return null;
    }

    // Prepare notification content based on status
    let title = '';
    let body = '';

    if (status === 'out_for_delivery') {
      title = 'Your Order is on the way! 🚚';
      body = `Order ${orderId.slice(0, 8).toUpperCase()} has been dispatched.`;
    } else if (status === 'delivered') {
      title = 'Order Delivered! 🎉';
      body = `Your order ${orderId.slice(0, 8).toUpperCase()} has been delivered. Enjoy your treats!`;
    } else if (status === 'confirmed') {
      title = 'Order Confirmed! ✅';
      body = `We have started processing your order ${orderId.slice(0, 8).toUpperCase()}.`;
    } else if (status === 'waiting_for_approval') {
      title = 'Order Pending Approval ⏳';
      body = `Your same-day order ${orderId.slice(0, 8).toUpperCase()} is waiting for baker approval.`;
    } else if (status === 'rejected') {
      title = 'Order Rejected ❌';
      body = `Unfortunately, we cannot fulfill your same-day order ${orderId.slice(0, 8).toUpperCase()} at this time.`;
    } else {
      // Don't notify for other status changes like 'baking' unless requested
      return null;
    }

    // Fetch user's Expo pushToken from the users collection
    const userDoc = await admin.firestore().collection('users').doc(userId).get();
    if (!userDoc.exists) {
      console.log(`User ${userId} not found.`);
      return null;
    }

    const userData = userDoc.data();
    const pushToken = userData.pushToken; // IMPORTANT: Using pushToken instead of fcmToken

    if (!pushToken || !pushToken.startsWith('ExponentPushToken')) {
      console.log(`User ${userId} does not have a valid Expo pushToken.`);
      return null;
    }

    // Send the push notification via Expo API
    const message = {
      to: pushToken,
      sound: 'default',
      priority: 'high',
      title: title,
      body: body,
      data: { type: 'order', orderId: orderId }
    };

    await sendExpoPushMessages([message]);

    return null;
  });

/**
 * Triggered when a new notification document is created in the 'notifications' collection.
 * This is used for broadcasting messages to all users from the Admin Panel.
 */
exports.broadcastNotification = functions.firestore
  .document('notifications/{notificationId}')
  .onCreate(async (snap, context) => {
    const data = snap.data();
    
    // The admin panel will write sent: false initially.
    if (data.sent) {
      return null; 
    }

    try {
      // Fetch all users to get their push tokens
      const usersSnapshot = await admin.firestore().collection('users').get();
      const messages = [];

      usersSnapshot.forEach((doc) => {
        const userData = doc.data();
        const pushToken = userData.pushToken;

        if (pushToken && pushToken.startsWith('ExponentPushToken')) {
          messages.push({
            to: pushToken,
            sound: 'default',
            priority: 'high',
            title: data.title,
            body: data.body,
            data: { type: 'promo' }
          });
        }
      });

      if (messages.length === 0) {
        console.log('No valid Expo push tokens found for broadcast.');
        return snap.ref.update({ sent: true, error: 'No tokens found' });
      }

      await sendExpoPushMessages(messages);
      
      // Update the document to mark it as sent
      return snap.ref.update({ sent: true, sentAt: admin.firestore.FieldValue.serverTimestamp() });
    } catch (error) {
      console.error('Error broadcasting message:', error);
      return snap.ref.update({ sent: false, error: error.message });
    }
  });

/**
 * Stripe Payment Intent Creation
 */
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY || '');

exports.createPaymentIntent = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be logged in.');
  }

  const amount = data.amount; // amount in smallest currency unit (e.g. cents)
  
  if (!amount || amount < 1) {
    throw new functions.https.HttpsError('invalid-argument', 'Amount must be greater than 0.');
  }

  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amount,
      currency: 'pkr',
      automatic_payment_methods: {
        enabled: true,
      },
    });

    return {
      clientSecret: paymentIntent.client_secret,
    };
  } catch (error) {
    console.error('Stripe Error:', error);
    throw new functions.https.HttpsError('internal', 'Unable to create payment intent.');
  }
});

