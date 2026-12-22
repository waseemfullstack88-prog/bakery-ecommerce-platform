const { initializeApp } = require('firebase/app');
const { getFirestore, collection, addDoc, getDocs, doc, deleteDoc, updateDoc } = require('firebase/firestore');

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY,
  authDomain: process.env.FIREBASE_AUTH_DOMAIN,
  projectId: process.env.FIREBASE_PROJECT_ID,
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const fs = require('fs');
const path = require('path');

const getBase64 = (filename) => {
  try {
    const filePath = path.join(__dirname, 'assets', 'categories', filename);
    const b64 = fs.readFileSync(filePath, 'base64');
    return `data:image/png;base64,${b64}`;
  } catch (e) {
    console.error('Failed to read image:', filename);
    return '';
  }
};

const pinkWeddingCakeB64 = getBase64('pink_wedding_cake.png');
const tastyBrownieB64 = getBase64('tasty_brownie.png');
const anniversaryCakeB64 = getBase64('anniversary_cake.png');
const vanillaCakeB64 = getBase64('vanilla_cake.png');
const babyCakeB64 = getBase64('baby_cake.png');
const chocolateCakeB64 = getBase64('chocolate_cake.png');
const redVelvetCakeB64 = getBase64('red_velvet_cake.png');
const cookiesB64 = getBase64('cookies.png');
const customCakeB64 = getBase64('custom_cake.png');

const categoriesToSeed = [
  { name: 'Cake', emoji: '🎂', status: 'Active', image: '' },
  { name: 'cup cake', emoji: '🧁', status: 'Active', image: '' },
  { name: 'donuts', emoji: '🍩', status: 'Active', image: '' },
  { name: 'Custom cakes', emoji: '🎨', image: customCakeB64, status: 'Active' },
  { name: 'weednig cakes', emoji: '💍', image: pinkWeddingCakeB64, status: 'Active' },
  { name: 'Brownies', emoji: '🍫', image: tastyBrownieB64, status: 'Active' },
  { name: 'Anniversary Cake', emoji: '🎉', image: anniversaryCakeB64, status: 'Active' },
  { name: 'Vanilla Cake', emoji: '🍰', image: vanillaCakeB64, status: 'Active' },
  { name: 'Baby Cake', emoji: '🍼', image: babyCakeB64, status: 'Active' },
  { name: 'Chocolate Cake', emoji: '🍫', image: chocolateCakeB64, status: 'Active' },
  { name: 'Red Velvet Cake', emoji: '🍰', image: redVelvetCakeB64, status: 'Active' },
  { name: 'Cookies', emoji: '🍪', image: cookiesB64, status: 'Active' }
];

const quickActionsToSeed = [
  { label: 'Birthday Cakes', emoji: '🎉', category: 'Cake', status: 'Active' },
  { label: 'Wedding Cakes', emoji: '💍', category: 'weednig cakes', status: 'Active' },
  { label: 'Engagement Cakes', emoji: '💖', category: 'weednig cakes', status: 'Active' },
  { label: 'Graduation Cakes', emoji: '🎓', category: 'Cake', status: 'Active' },
  { label: 'Good Wishes', emoji: '🌸', category: 'Cake', status: 'Active' },
  { label: 'Build Your Cake', emoji: '🎂', category: 'custom_builder', status: 'Active' }
];

async function seed() {
  try {
    console.log('Seeding categories into Firestore...');
    const catColRef = collection(db, 'categories');
    
    // Clear existing categories first to prevent duplicates
    const catSnap = await getDocs(catColRef);
    for (const docSnap of catSnap.docs) {
      console.log('Deleting existing category doc:', docSnap.id, docSnap.data().name);
      await deleteDoc(doc(db, 'categories', docSnap.id));
    }
    
    for (const cat of categoriesToSeed) {
      const docRef = await addDoc(catColRef, {
        ...cat,
        createdAt: new Date()
      });
      console.log(`Added category: ${cat.name} with ID: ${docRef.id}`);
    }

    console.log('Seeding quick actions into Firestore...');
    const qaColRef = collection(db, 'quick_actions');

    // Clear existing quick actions first
    const qaSnap = await getDocs(qaColRef);
    for (const docSnap of qaSnap.docs) {
      console.log('Deleting existing quick action doc:', docSnap.id, docSnap.data().label);
      await deleteDoc(doc(db, 'quick_actions', docSnap.id));
    }

    for (const action of quickActionsToSeed) {
      const docRef = await addDoc(qaColRef, {
        ...action,
        createdAt: new Date()
      });
      console.log(`Added quick action: ${action.label} with ID: ${docRef.id}`);
    }

    console.log('Updating product categories to align with new categories...');
    const prodColRef = collection(db, 'products');
    const prodSnap = await getDocs(prodColRef);
    for (const docSnap of prodSnap.docs) {
      const data = docSnap.data();
      const currentCategory = data.category || '';
      let newCategoryName = currentCategory;

      if (currentCategory.toLowerCase() === 'cakes') {
        newCategoryName = 'Cake';
      } else if (currentCategory.toLowerCase() === 'cupcakes' || currentCategory.toLowerCase() === 'cup cake') {
        newCategoryName = 'cup cake';
      } else if (currentCategory.toLowerCase() === 'donuts' || currentCategory.toLowerCase() === 'donut') {
        newCategoryName = 'donuts';
      } else if (currentCategory.toLowerCase() === 'custom cakes') {
        newCategoryName = 'Custom cakes';
      } else if (currentCategory.toLowerCase() === 'wedding cakes' || currentCategory.toLowerCase() === 'weednig cakes') {
        newCategoryName = 'weednig cakes';
      } else if (currentCategory.toLowerCase() === 'brownies') {
        newCategoryName = 'cup cake';
      }

      if (newCategoryName !== currentCategory) {
        console.log(`Updating product "${data.name}" category from "${currentCategory}" to "${newCategoryName}"`);
        await updateDoc(doc(db, 'products', docSnap.id), { category: newCategoryName });
      }
    }
    
    console.log('Seeding and updating completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
}

seed();
