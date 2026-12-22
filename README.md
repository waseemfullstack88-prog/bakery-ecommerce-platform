# Bakery E-Commerce Platform (Web Admin + Mobile Customer App)

A full-stack bakery ordering and management platform powered by React, React Native (Expo), and Firebase (Authentication, Firestore, Storage, Cloud Functions), with Stripe checkout and Expo push notifications.

## Architecture

- **`src/` (Admin Web Panel)**: React 19 + Vite + Recharts dashboard for managing products, categories, custom cake builder options, orders, custom cake requests, inventory, customer reviews, live chat, and broadcast notifications.
- **`customer-app/` (Customer Mobile App)**: React Native + Expo SDK 54 mobile app with product catalog, custom cake builder, cart & Stripe/COD checkout, order tracking, real-time customer-admin chat, and favorites.
- **`functions/` (Firebase Cloud Functions)**: Server-side Stripe PaymentIntent creation and automated Expo push notification delivery on order updates and broadcasts.

## Setup

### 1. Admin Web Panel
```bash
npm install
cp .env.example .env
# Fill in your Firebase credentials in .env
npm run dev
```

### 2. Customer Mobile App
```bash
cd customer-app
npm install
cp .env.example .env
# Fill in your Firebase and Stripe publishable keys in .env
npx expo start
```

### 3. Firebase Cloud Functions
```bash
cd functions
npm install
cp .env.example .env
# Set STRIPE_SECRET_KEY in .env or Firebase Secrets
```
