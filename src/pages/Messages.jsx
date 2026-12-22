import { useState, useEffect, useRef } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, doc, updateDoc, increment, getDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { Send, Loader2, MessageSquare, ShoppingBag, Eye, X, CheckCircle2, ArrowRight, DollarSign, Calendar, MapPin, User } from 'lucide-react';

const PAYMENT_METHODS_MAP = {
  cod: 'Cash on Delivery 💵',
  easypaisa: 'Easypaisa 📱',
  jazzcash: 'JazzCash 📲',
  nayapay: 'NayaPay 💳',
  bank: 'Bank Transfer 🏦',
  card: 'Credit/Debit Card 💳'
};

const Messages = () => {
  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [chatsLoading, setChatsLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);

  // States for custom order specs inside chat
  const [activeCustomReq, setActiveCustomReq] = useState(null);
  const [quoteVal, setQuoteVal] = useState('');
  const [isUpdatingQuote, setIsUpdatingQuote] = useState(false);
  const [showConvertForm, setShowConvertForm] = useState(false);
  const [finalPrice, setFinalPrice] = useState('');
  const [finalWeight, setFinalWeight] = useState('');
  const [fulfillment, setFulfillment] = useState('delivery');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Rawalpindi');
  const [deliveryCharges, setDeliveryCharges] = useState('150');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('12 PM - 3 PM');
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [orderNotes, setOrderNotes] = useState('');
  const [isConverting, setIsConverting] = useState(false);

  const typingTimeoutRef = useRef(null);
  const messagesEndRef = useRef(null);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, selectedChat]);

  // Subscribe to all conversations list
  useEffect(() => {
    const q = query(collection(db, 'chats'), orderBy('lastMessageTime', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setChats(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setChatsLoading(false);
    }, (error) => {
      console.error("Chats subscription error:", error);
      setChatsLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Parse URL parameters for auto-selecting conversation
  useEffect(() => {
    if (chats.length > 0) {
      const params = new URLSearchParams(window.location.search);
      const queryChatId = params.get('chatId');
      if (queryChatId) {
        const found = chats.find(c => c.id === queryChatId);
        if (found) {
          setSelectedChat(found);
          // Clear query params
          window.history.replaceState(null, '', '/messages');
        }
      }
    }
  }, [chats]);

  // Subscribe to messages of selected conversation
  useEffect(() => {
    if (!selectedChat) {
      setMessages([]);
      return;
    }

    setMessagesLoading(true);

    // Clear unread badge for admin
    const chatRef = doc(db, 'chats', selectedChat.id);
    updateDoc(chatRef, { adminUnread: 0 }).catch(console.error);

    const q = query(collection(db, 'chats', selectedChat.id, 'messages'), orderBy('timestamp', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setMessagesLoading(false);
    }, (error) => {
      console.error("Messages subscription error:", error);
      setMessagesLoading(false);
    });

    return () => {
      unsubscribe();
      // Reset typing status on exit
      updateDoc(chatRef, { adminTyping: false }).catch(console.error);
    };
  }, [selectedChat?.id]);

  // Handle typing input
  const handleInputChange = (e) => {
    setInput(e.target.value);
    
    if (!selectedChat) return;

    if (!isTyping) {
      setIsTyping(true);
      const chatRef = doc(db, 'chats', selectedChat.id);
      updateDoc(chatRef, { adminTyping: true }).catch(console.error);
    }

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      if (selectedChat) {
        const chatRef = doc(db, 'chats', selectedChat.id);
        updateDoc(chatRef, { adminTyping: false }).catch(console.error);
      }
    }, 2000);
  };

  // Send Message
  const sendMessage = async () => {
    if (!input.trim() || !selectedChat) return;
    const textToSend = input.trim();
    setInput('');
    setIsTyping(false);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    try {
      const chatId = selectedChat.id;
      const messagesRef = collection(db, 'chats', chatId, 'messages');

      await addDoc(messagesRef, {
        senderId: 'admin',
        senderName: 'Alizay Baking',
        text: textToSend,
        imageUrl: null,
        messageType: 'text',
        timestamp: serverTimestamp(),
        isRead: false
      });

      const chatRef = doc(db, 'chats', chatId);
      await updateDoc(chatRef, {
        lastMessage: textToSend,
        lastMessageTime: serverTimestamp(),
        userUnread: increment(1),
        adminTyping: false
      });

      // Send a notification to the customer's bell icon
      await addDoc(collection(db, 'notifications'), {
        userId: chatId.replace('chat_', ''),
        title: 'New Message from Bakery 💬',
        body: textToSend.length > 50 ? textToSend.slice(0, 47) + '...' : textToSend,
        type: 'chat',
        createdAt: serverTimestamp(),
        isRead: false
      });
    } catch (err) {
      console.error('Error sending message:', err);
    }
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Custom cake specs functions inside chat
  const openCustomRequestModal = async (customCakeId) => {
    try {
      const reqRef = doc(db, 'customOrders', customCakeId);
      const docSnap = await getDoc(reqRef);
      if (docSnap.exists()) {
        const reqData = { id: docSnap.id, ...docSnap.data() };
        setActiveCustomReq(reqData);
        setQuoteVal(reqData.quotePrice || '');
        setFinalPrice(reqData.quotePrice || '');
        setFinalWeight(reqData.weight || '2 lb');
        setShowConvertForm(false);
      } else {
        alert("Custom request not found.");
      }
    } catch (e) {
      console.error(e);
      alert("Failed to load specifications.");
    }
  };

  const handleSendQuote = async () => {
    if (!quoteVal || isNaN(Number(quoteVal))) {
      alert("Please enter a valid price.");
      return;
    }
    setIsUpdatingQuote(true);
    try {
      const customOrderRef = doc(db, 'customOrders', activeCustomReq.id);
      
      await updateDoc(customOrderRef, {
        quotePrice: Number(quoteVal),
        status: 'quote_sent'
      });

      const chatId = selectedChat.id;
      const messagesRef = collection(db, 'chats', chatId, 'messages');

      await addDoc(messagesRef, {
        senderId: 'admin',
        senderName: 'Alizay Baking',
        text: `💰 Custom Cake Quotation:\n- Weight: ${activeCustomReq.weight}\n- Flavor: ${activeCustomReq.flavor}\n- Quote Price: PKR ${Number(quoteVal).toLocaleString()}\nLet me know if you would like to proceed!`,
        messageType: 'text',
        timestamp: serverTimestamp(),
        isRead: false
      });

      await updateDoc(doc(db, 'chats', chatId), {
        lastMessage: `💰 Quote: PKR ${Number(quoteVal).toLocaleString()}`,
        lastMessageTime: serverTimestamp(),
        userUnread: increment(1)
      });

      await addDoc(collection(db, 'notifications'), {
        userId: activeCustomReq.userId,
        title: 'Custom Cake Quote Sent! 💰',
        body: `We have sent a quotation of PKR ${Number(quoteVal).toLocaleString()} for request #${activeCustomReq.id.slice(0, 8).toUpperCase()}. Check details in chat!`,
        type: 'chat',
        createdAt: serverTimestamp(),
        isRead: false
      });

      setActiveCustomReq(prev => ({ ...prev, quotePrice: Number(quoteVal), status: 'quote_sent' }));
      alert("Quotation sent successfully!");
    } catch (e) {
      console.error(e);
      alert("Failed to update quote.");
    } finally {
      setIsUpdatingQuote(false);
    }
  };

  const formatFulfillmentCharges = (val) => {
    setFulfillment(val);
    if (val === 'pickup') {
      setDeliveryCharges('0');
    } else {
      setDeliveryCharges('150');
    }
  };

  const handleConvertOrder = async () => {
    if (!finalPrice || isNaN(Number(finalPrice))) {
      alert("Please enter final price.");
      return;
    }
    if (!deliveryDate) {
      alert("Please select delivery date.");
      return;
    }
    if (fulfillment === 'delivery' && !address.trim()) {
      alert("Please enter delivery address.");
      return;
    }

    setIsConverting(true);
    try {
      const ordersRef = collection(db, 'orders');

      const orderData = {
        userId: activeCustomReq.userId,
        userName: activeCustomReq.userName || 'Customer',
        userPhone: activeCustomReq.userPhone || '',
        products: [
          {
            productId: 'custom_cake',
            productName: `Custom Cake (${activeCustomReq.flavor} / ${activeCustomReq.shape})`,
            quantity: 1,
            originalPrice: Number(finalPrice),
            discount: 0,
            customization: {
              shape: activeCustomReq.shape,
              layers: activeCustomReq.layers,
              weight: finalWeight,
              flavor: activeCustomReq.flavor,
              frosting: activeCustomReq.frosting,
              theme: activeCustomReq.theme || 'Not selected',
              decoration: activeCustomReq.decoration,
              message: activeCustomReq.message || '',
              font: activeCustomReq.font || 'Script',
              specialInstructions: activeCustomReq.specialInstructions || '',
              designImageUrl: activeCustomReq.designImageUrl || '',
              inspirationVideoUrl: activeCustomReq.inspirationVideoUrl || ''
            }
          }
        ],
        fulfillmentType: fulfillment,
        deliveryAddress: fulfillment === 'pickup' ? 'Bakery Pickup' : address,
        deliveryCity: fulfillment === 'pickup' ? 'Bakery Pickup' : city,
        deliveryDate,
        deliveryTime: timeSlot,
        deliveryFee: fulfillment === 'pickup' ? 0 : Number(deliveryCharges),
        totalAmount: Number(finalPrice) + (fulfillment === 'pickup' ? 0 : Number(deliveryCharges)),
        advancePaid: 0,
        paymentMethod,
        status: 'confirmed',
        isCustom: true,
        customOrderId: activeCustomReq.id,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const docRef = await addDoc(ordersRef, orderData);

      const customOrderRef = doc(db, 'customOrders', activeCustomReq.id);
      await updateDoc(customOrderRef, {
        status: 'confirmed',
        convertedOrderId: docRef.id
      });

      const chatId = selectedChat.id;
      await addDoc(collection(db, `chats/${chatId}/messages`), {
        senderId: 'admin',
        senderName: 'Alizay Baking',
        text: `🎉 Custom cake request has been approved and confirmed as Order #${docRef.id.slice(0, 8).toUpperCase()}!\nDelivery/Collection Date: ${deliveryDate} (${timeSlot})`,
        messageType: 'text',
        timestamp: serverTimestamp(),
        isRead: false
      });

      await updateDoc(doc(db, 'chats', chatId), {
        lastMessage: `🎉 Custom order confirmed!`,
        lastMessageTime: serverTimestamp(),
        userUnread: increment(1)
      });

      await addDoc(collection(db, 'notifications'), {
        userId: activeCustomReq.userId,
        title: 'Custom Cake Order Confirmed! 🎉',
        body: `Your custom cake request #${activeCustomReq.id.slice(0, 8).toUpperCase()} has been converted into a confirmed order. Delivery date: ${deliveryDate}.`,
        type: 'order',
        orderId: docRef.id,
        createdAt: serverTimestamp(),
        isRead: false
      });

      alert("Order created successfully!");
      setActiveCustomReq(null);
      setShowConvertForm(false);
    } catch (e) {
      console.error(e);
      alert("Failed to convert order.");
    } finally {
      setIsConverting(false);
    }
  };

  return (
    <div className="animate-fade-in" style={{ height: 'calc(100vh - 120px)', display: 'flex', flexDirection: 'column' }}>
      <div className="page-header" style={{ marginBottom: '1rem' }}>
        <h1 style={{ fontSize: '1.75rem' }}>Live Chat Support</h1>
        <p style={{ color: 'var(--color-text-muted)' }}>Respond to customer inquiries and review custom requests in real-time.</p>
      </div>

      <div className="glass" style={{ flex: 1, display: 'flex', overflow: 'hidden', borderRadius: '12px' }}>
        
        {/* Left conversations list */}
        <div style={{ width: '300px', display: 'flex', flexDirection: 'column', borderRight: '1px solid var(--glass-border)', background: 'rgba(255, 255, 255, 0.2)' }}>
          <div style={{ padding: '1rem', borderBottom: '1px solid var(--glass-border)', background: 'rgba(255,255,255,0.4)', fontWeight: 'bold' }}>
            Conversations
          </div>
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {chatsLoading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
                <Loader2 className="animate-spin" size={24} color="var(--color-primary)" />
              </div>
            ) : chats.length === 0 ? (
              <div style={{ textAlign: 'center', color: 'var(--color-text-muted)', padding: '2rem' }}>No conversations yet.</div>
            ) : (
              chats.map((chat) => (
                <div
                  key={chat.id}
                  onClick={() => setSelectedChat(chat)}
                  style={{
                    padding: '1rem',
                    cursor: 'pointer',
                    borderBottom: '1px solid var(--glass-border)',
                    background: selectedChat?.id === chat.id ? 'rgba(135, 206, 235, 0.15)' : 'transparent',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                    transition: 'background 0.2s'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: '0.95rem' }}>{chat.userName || 'Guest'}</strong>
                    {chat.adminUnread > 0 && (
                      <span style={{
                        background: '#ef4444',
                        color: 'white',
                        borderRadius: '10px',
                        padding: '2px 6px',
                        fontSize: '0.75rem',
                        fontWeight: 'bold'
                      }}>
                        {chat.adminUnread}
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                    <span style={{ 
                      maxWidth: '180px', 
                      overflow: 'hidden', 
                      textOverflow: 'ellipsis', 
                      whiteSpace: 'nowrap',
                      fontStyle: chat.userTyping ? 'italic' : 'normal',
                      color: chat.userTyping ? 'var(--color-primary)' : 'inherit',
                      fontWeight: chat.adminUnread > 0 ? '600' : 'normal'
                    }}>
                      {chat.userTyping ? 'typing...' : chat.lastMessage}
                    </span>
                    <span style={{ fontSize: '0.75rem' }}>
                      {chat.lastMessageTime ? new Date(chat.lastMessageTime.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right chat panel */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: 'rgba(255, 255, 255, 0.1)' }}>
          {selectedChat ? (
            <>
              {/* Chat Header */}
              <div style={{ padding: '1rem', borderBottom: '1px solid var(--glass-border)', background: 'rgba(255, 255, 255, 0.4)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <strong style={{ fontSize: '1.05rem' }}>{selectedChat.userName || 'Guest'}</strong>
                  {selectedChat.userTyping && (
                    <span style={{ marginLeft: '10px', fontSize: '0.8rem', color: 'var(--color-primary)', fontStyle: 'italic' }}>
                      typing...
                    </span>
                  )}
                </div>
                <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>ID: {selectedChat.id.replace('chat_', '').slice(0, 8)}</span>
              </div>

              {/* Chat Messages */}
              <div style={{ flex: 1, padding: '1.5rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {messagesLoading ? (
                  <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
                    <Loader2 className="animate-spin" size={30} color="var(--color-primary)" />
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMe = msg.senderId === 'admin';
                    return (
                      <div
                        key={msg.id}
                        style={{
                          alignSelf: isMe ? 'flex-end' : 'flex-start',
                          maxWidth: '70%',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '4px'
                        }}
                      >
                        <div
                          style={{
                            background: isMe ? 'var(--color-primary)' : 'white',
                            color: isMe ? 'white' : 'inherit',
                            padding: '0.75rem 1rem',
                            borderRadius: '12px',
                            borderTopRightRadius: isMe ? '0px' : '12px',
                            borderTopLeftRadius: !isMe ? '0px' : '12px',
                            boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
                            border: isMe ? 'none' : '1px solid var(--glass-border)'
                          }}
                        >
                          {/* Render based on messageType */}
                          {msg.messageType === 'image' && msg.imageUrl ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                              <img 
                                src={msg.imageUrl} 
                                alt="Shared reference" 
                                style={{ maxWidth: '100%', maxHeight: '250px', borderRadius: '8px', cursor: 'zoom-in' }}
                                onClick={() => window.open(msg.imageUrl, '_blank')}
                              />
                              {msg.text && <div>{msg.text}</div>}
                            </div>
                          ) : msg.messageType === 'order' && msg.orderInfo ? (
                            <div style={{ background: isMe ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.02)', padding: '10px', borderRadius: '8px', borderLeft: '3px solid var(--color-primary)' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 'bold', fontSize: '0.85rem', marginBottom: '4px' }}>
                                <ShoppingBag size={14} /> Shared Order Details
                              </div>
                              <div style={{ fontSize: '0.9rem' }}>Order ID: {msg.orderInfo.orderId?.slice(0, 8).toUpperCase()}</div>
                              <div style={{ fontSize: '0.8rem', opacity: 0.9 }}>Total: PKR {Math.round(msg.orderInfo.totalAmount || 0).toLocaleString()}</div>
                              <div style={{ fontSize: '0.8rem', opacity: 0.9 }}>Status: {msg.orderInfo.status}</div>
                            </div>
                          ) : msg.messageType === 'custom_cake' && msg.customCakeId ? (
                            <div style={{ background: isMe ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.02)', padding: '10px', borderRadius: '8px', borderLeft: '3px solid var(--color-primary)' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 'bold', fontSize: '0.85rem', marginBottom: '4px' }}>
                                🍰 Custom Cake Request Details
                              </div>
                              <div style={{ fontSize: '0.9rem', whiteSpace: 'pre-line' }}>{msg.text}</div>
                              {msg.imageUrl && (
                                <img 
                                  src={msg.imageUrl} 
                                  alt="Shared reference" 
                                  style={{ maxWidth: '100%', maxHeight: '180px', borderRadius: '8px', marginTop: '8px', cursor: 'zoom-in' }}
                                  onClick={() => window.open(msg.imageUrl, '_blank')}
                                />
                              )}
                              <button 
                                className="btn btn-primary"
                                style={{ width: '100%', padding: '6px 12px', fontSize: '0.8rem', marginTop: '10px', display: 'flex', justifyContent: 'center', gap: '4px', background: 'var(--color-primary)' }}
                                onClick={() => openCustomRequestModal(msg.customCakeId)}
                              >
                                View Specs & Quote
                              </button>
                            </div>
                          ) : (
                            <div>{msg.text}</div>
                          )}
                        </div>
                        <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', alignSelf: isMe ? 'flex-end' : 'flex-start' }}>
                          {formatTime(msg.timestamp)}
                        </span>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Chat Input */}
              <div style={{ padding: '1rem', borderTop: '1px solid var(--glass-border)', display: 'flex', gap: '0.5rem', background: 'rgba(255,255,255,0.4)' }}>
                <input
                  type="text"
                  placeholder="Type a message..."
                  style={{
                    flex: 1,
                    padding: '0.75rem 1rem',
                    borderRadius: '20px',
                    border: '1px solid var(--glass-border)',
                    outline: 'none',
                    background: 'white',
                    fontFamily: 'Outfit'
                  }}
                  value={input}
                  onChange={handleInputChange}
                  onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                />
                <button
                  className="btn btn-primary"
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '20px',
                    padding: 0,
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center'
                  }}
                  onClick={sendMessage}
                  disabled={!input.trim()}
                >
                  <Send size={16} />
                </button>
              </div>
            </>
          ) : (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', color: 'var(--color-text-muted)', gap: '10px' }}>
              <MessageSquare size={48} strokeWidth={1.5} />
              <span>Select a conversation to start messaging</span>
            </div>
          )}
        </div>

      </div>

      {/* DETAILED VIEW MODAL INSIDE CHAT */}
      {activeCustomReq && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 2000,
          padding: '20px'
        }} onClick={() => { if(!isConverting) setActiveCustomReq(null); }}>
          
          <div style={{
            background: 'white',
            borderRadius: '16px',
            padding: '2rem',
            width: '100%',
            maxWidth: '900px',
            maxHeight: '90vh',
            overflowY: 'auto',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
            position: 'relative',
            color: '#1e293b'
          }} onClick={(e) => e.stopPropagation()}>
            
            <button 
              style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', border: 'none', background: 'none', cursor: 'pointer', color: '#64748b' }}
              onClick={() => setActiveCustomReq(null)}
              disabled={isConverting}
            >
              <X size={24} />
            </button>

            <h2 style={{ fontSize: '1.4rem', fontWeight: 'bold', marginBottom: '1.5rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              🍰 Custom Request Details <span style={{ fontSize: '0.95rem', color: '#64748b', fontWeight: 'normal' }}>#{activeCustomReq.id.slice(0, 8).toUpperCase()}</span>
            </h2>

            <div style={{ display: 'grid', gridTemplateColumns: showConvertForm ? '1fr' : '1fr 1fr', gap: '2rem' }}>
              
              {/* SPECS */}
              {!showConvertForm && (
                <div>
                  <h3 style={{ fontWeight: 'bold', fontSize: '1.05rem', marginBottom: '0.75rem', color: 'var(--color-primary)' }}>Cake Specifications</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem 0.5rem', background: '#f8fafc', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem', fontSize: '0.85rem' }}>
                    <div><strong>Customer Name:</strong><div style={{ marginTop: '2px', color: '#475569' }}>{activeCustomReq.userName || 'Customer'}</div></div>
                    <div><strong>Phone:</strong><div style={{ marginTop: '2px', color: '#475569' }}>{activeCustomReq.userPhone || 'N/A'}</div></div>
                    <div><strong>Flavor:</strong><div style={{ marginTop: '2px', color: '#475569' }}>{activeCustomReq.flavor}</div></div>
                    <div><strong>Weight:</strong><div style={{ marginTop: '2px', color: '#475569' }}>{activeCustomReq.weight || '1 lb'}</div></div>
                    <div><strong>Frosting:</strong><div style={{ marginTop: '2px', color: '#475569' }}>{activeCustomReq.frosting}</div></div>
                    <div><strong>Decoration:</strong><div style={{ marginTop: '2px', color: '#475569' }}>{activeCustomReq.decoration}</div></div>
                    <div><strong>Shape:</strong><div style={{ marginTop: '2px', color: '#475569' }}>{activeCustomReq.shape}</div></div>
                    <div><strong>Layers:</strong><div style={{ marginTop: '2px', color: '#475569' }}>{activeCustomReq.layers}</div></div>
                    <div><strong>Theme Color:</strong><div style={{ marginTop: '2px', color: '#475569' }}>{activeCustomReq.theme || 'Not selected'}</div></div>
                    <div><strong>Font style:</strong><div style={{ marginTop: '2px', color: '#475569' }}>{activeCustomReq.font || 'Script'}</div></div>
                    <div style={{ gridColumn: 'span 2' }}><strong>Message on Cake:</strong><div style={{ marginTop: '2px', color: '#475569', fontStyle: 'italic' }}>"{activeCustomReq.message || 'None'}"</div></div>
                  </div>

                  <div style={{ marginBottom: '1.5rem', fontSize: '0.85rem' }}>
                    <strong>Special Instructions:</strong>
                    <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '8px', marginTop: '6px', color: '#475569', minHeight: '50px' }}>
                      {activeCustomReq.specialInstructions || 'No special instructions provided.'}
                    </div>
                  </div>

                  {/* QUOTE FORM */}
                  <div style={{ background: 'rgba(135, 206, 235, 0.1)', border: '1px dashed var(--color-primary)', padding: '1rem', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.9rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong>Current Quote Price:</strong>
                      <span style={{ fontWeight: 'bold', color: 'var(--color-primary)' }}>
                        {activeCustomReq.quotePrice > 0 ? `PKR ${Math.round(activeCustomReq.quotePrice).toLocaleString()}` : 'Awaiting Quote'}
                      </span>
                    </div>
                    {activeCustomReq.status !== 'confirmed' && (
                      <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                        <div style={{ position: 'relative', flex: 1 }}>
                          <DollarSign size={15} style={{ position: 'absolute', left: '10px', top: '10px', color: '#94a3b8' }} />
                          <input 
                            type="text" 
                            placeholder="Set Price Quote (PKR)..." 
                            style={{ width: '100%', padding: '6px 6px 6px 26px', border: '1px solid #cbd5e1', borderRadius: '6px', outline: 'none', fontSize: '0.85rem' }}
                            value={quoteVal}
                            onChange={(e) => setQuoteVal(e.target.value)}
                          />
                        </div>
                        <button 
                          className="btn btn-primary"
                          style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                          onClick={handleSendQuote}
                          disabled={isUpdatingQuote}
                        >
                          {isUpdatingQuote ? 'Sending...' : 'Send Quote'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* MEDIA & CONVERSION FORM */}
              {showConvertForm ? (
                <div style={{ width: '100%', fontSize: '0.85rem' }}>
                  <h3 style={{ fontWeight: 'bold', fontSize: '1.05rem', marginBottom: '1rem', color: '#10b981', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <ShoppingBag size={16} /> Convert to Formal Bakery Order
                  </h3>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.25rem' }}>
                    <div>
                      <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>Final Price (PKR)</label>
                      <input 
                        type="number" 
                        style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', outline: 'none' }}
                        value={finalPrice}
                        onChange={(e) => setFinalPrice(e.target.value)}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>Final Weight</label>
                      <input 
                        type="text" 
                        style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', outline: 'none' }}
                        value={finalWeight}
                        onChange={(e) => setFinalWeight(e.target.value)}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>Fulfillment Option</label>
                      <select 
                        style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', outline: 'none', background: 'white' }}
                        value={fulfillment}
                        onChange={(e) => formatFulfillmentCharges(e.target.value)}
                      >
                        <option value="delivery">Home Delivery</option>
                        <option value="pickup">Bakery Pickup</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>Delivery Charges</label>
                      <input 
                        type="number" 
                        style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', outline: 'none', background: '#f1f5f9' }}
                        value={deliveryCharges}
                        disabled={fulfillment === 'pickup'}
                        onChange={(e) => setDeliveryCharges(e.target.value)}
                      />
                    </div>
                    {fulfillment === 'delivery' && (
                      <div style={{ gridColumn: 'span 2' }}>
                        <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>Delivery Address</label>
                        <input 
                          type="text" 
                          style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', outline: 'none' }}
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                        />
                      </div>
                    )}
                    {fulfillment === 'delivery' && (
                      <div>
                        <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>City</label>
                        <input 
                          type="text" 
                          style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', outline: 'none' }}
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                        />
                      </div>
                    )}
                    <div>
                      <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>Fulfillment Date</label>
                      <input 
                        type="date" 
                        style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', outline: 'none' }}
                        value={deliveryDate}
                        onChange={(e) => setDeliveryDate(e.target.value)}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>Time Slot</label>
                      <input 
                        type="text" 
                        style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', outline: 'none' }}
                        value={timeSlot}
                        onChange={(e) => setTimeSlot(e.target.value)}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>Payment Method</label>
                      <select 
                        style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', outline: 'none', background: 'white' }}
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                      >
                        <option value="cod">Cash on Delivery (COD)</option>
                        <option value="bank">Bank Transfer</option>
                        <option value="easypaisa">Easypaisa</option>
                        <option value="jazzcash">JazzCash</option>
                        <option value="card">Card Payment</option>
                      </select>
                    </div>
                    <div style={{ gridColumn: 'span 2' }}>
                      <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>Order Notes</label>
                      <textarea 
                        rows="2" 
                        style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px', outline: 'none' }}
                        value={orderNotes}
                        onChange={(e) => setOrderNotes(e.target.value)}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button 
                      className="btn" 
                      style={{ flex: 1, background: '#f1f5f9', border: 'none', cursor: 'pointer', color: '#475569', padding: '8px' }}
                      onClick={() => setShowConvertForm(false)}
                      disabled={isConverting}
                    >
                      Back
                    </button>
                    <button 
                      className="btn btn-primary" 
                      style={{ flex: 2, background: '#10b981', display: 'flex', justifyContent: 'center', gap: '8px', padding: '8px' }}
                      onClick={handleConvertOrder}
                      disabled={isConverting}
                    >
                      {isConverting ? <Loader2 className="animate-spin" size={16} /> : <><CheckCircle2 size={16} /> Finalize Order</>}
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <h3 style={{ fontWeight: 'bold', fontSize: '1.05rem', marginBottom: '0.75rem', color: 'var(--color-primary)' }}>Inspiration Media</h3>
                  
                  {/* Image */}
                  <div style={{ marginBottom: '1.25rem' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: '600' }}>Reference Image:</span>
                    <div style={{ marginTop: '6px', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '6px', background: '#f8fafc', display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '140px' }}>
                      {activeCustomReq.designImageUrl ? (
                        <img 
                          src={activeCustomReq.designImageUrl} 
                          alt="Design Reference" 
                          style={{ maxWidth: '100%', maxHeight: '160px', borderRadius: '8px', cursor: 'zoom-in', objectFit: 'contain' }}
                          onClick={() => window.open(activeCustomReq.designImageUrl, '_blank')}
                        />
                      ) : (
                        <div style={{ color: '#94a3b8', fontSize: '0.8rem', textAlign: 'center' }}>No image attached.</div>
                      )}
                    </div>
                  </div>

                  {/* Video */}
                  <div style={{ marginBottom: '1.25rem' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: '600' }}>Inspiration Video:</span>
                    <div style={{ marginTop: '6px', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '6px', background: '#f8fafc', display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '140px' }}>
                      {activeCustomReq.inspirationVideoUrl ? (
                        <video 
                          src={activeCustomReq.inspirationVideoUrl} 
                          controls 
                          style={{ width: '100%', maxHeight: '160px', borderRadius: '8px', background: '#0f172a' }}
                        />
                      ) : (
                        <div style={{ color: '#94a3b8', fontSize: '0.8rem', textAlign: 'center' }}>No video attached.</div>
                      )}
                    </div>
                  </div>

                  {/* Approve */}
                  {activeCustomReq.status !== 'confirmed' && activeCustomReq.status !== 'cancelled' ? (
                    <button 
                      className="btn"
                      style={{ width: '100%', background: '#10b981', color: 'white', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', padding: '10px', fontWeight: 'bold', fontSize: '0.85rem' }}
                      onClick={() => setShowConvertForm(true)}
                    >
                      Approve & Convert to Order <ArrowRight size={16} />
                    </button>
                  ) : activeCustomReq.status === 'confirmed' ? (
                    <div style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', padding: '10px', borderRadius: '8px', textAlign: 'center', fontWeight: 'bold', fontSize: '0.85rem' }}>
                      ✓ Converted to Order #{activeCustomReq.convertedOrderId?.slice(0, 8).toUpperCase()}
                    </div>
                  ) : null}
                </div>
              )}

            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default Messages;
