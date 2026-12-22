// src/constants/orderConstants.js

export const ORDER_STATUS = [
  {
    key: 'placed',
    label: 'Order Placed',
    emoji: '📋',
    description: 'Your order has been received'
  },
  {
    key: 'confirmed',
    label: 'Confirmed',
    emoji: '✅',
    description: 'Baker has confirmed your order'
  },
  {
    key: 'baking',
    label: 'Baking in Progress',
    emoji: '👨‍🍳',
    description: 'Your cake is being baked with love'
  },
  {
    key: 'decorating',
    label: 'Decorating',
    emoji: '🎨',
    description: 'Adding the finishing touches'
  },
  {
    key: 'out_for_delivery',
    label: 'Out for Delivery',
    emoji: '🚗',
    description: 'Your order is on the way!'
  },
  {
    key: 'delivered',
    label: 'Delivered',
    emoji: '🎉',
    description: 'Enjoy your delicious treat!'
  }
];

export const PAYMENT_METHODS = [
  {
    key: 'card',
    label: 'Credit/Debit Card',
    icon: '💳',
    description: 'Pay securely using Card'
  },
  {
    key: 'cod',
    label: 'Cash on Delivery',
    icon: '💵',
    description: 'Pay when you receive'
  },
  {
    key: 'jazzcash',
    label: 'JazzCash',
    icon: '📲',
    description: 'Pay via JazzCash'
  }
];

export const DELIVERY_CHARGES = {
  base: 150,
  description: 'Standard delivery within city',
  freeAbove: 3000,
  freeMessage: 'Free delivery on orders above PKR 3,000!'
};
