const { initializeApp } = require('firebase/app');
const { getFirestore, collection, addDoc, getDocs, doc, deleteDoc } = require('firebase/firestore');

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY,
  authDomain: process.env.FIREBASE_AUTH_DOMAIN,
  projectId: process.env.FIREBASE_PROJECT_ID,
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.FIREBASE_APP_ID
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const productsToSeed = [
  {
    name: 'Chocolate Rose Truffle Cake',
    category: 'Cake',
    price: 1200,
    description: 'Rich Belgian chocolate truffle cake layered with velvety ganache, decorated with pastel rose-pink frosting flowers and gold flakes. Perfect for cocoa lovers.',
    rating: 4.9,
    reviewCount: 124,
    image: '/images/chocolate_truffle.png',
    flavors: ['Chocolate', 'Vanilla', 'Red Velvet'],
    sizes: ['1lb', '2lb', '3lb'],
    isAvailable: true,
    isFeatured: true,
    discount: 10
  },
  {
    name: 'Gourmet Rose Velvet Cupcakes',
    category: 'cup cake',
    price: 120,
    description: 'Fresh red velvet cupcakes topped with velvety cream cheese frosting swirls, edible pink rose petals, and subtle gold sparkles.',
    rating: 4.8,
    reviewCount: 98,
    image: '/images/rose_velvet_cupcake.png',
    flavors: ['Red Velvet'],
    sizes: ['6pcs', '12pcs'],
    isAvailable: true,
    isFeatured: true,
    discount: 0
  },
  {
    name: 'Gold Dust Pink Glazed Donuts',
    category: 'donuts',
    price: 90,
    description: 'Fluffy baked donuts coated in a sweet pastel pink glaze, finished with white chocolate drizzle and edible gold sparkles.',
    rating: 4.7,
    reviewCount: 88,
    image: '/images/pink_donut.png',
    flavors: ['Vanilla'],
    sizes: ['6pcs', '12pcs'],
    isAvailable: true,
    isFeatured: true,
    discount: 0
  },
  {
    name: 'Rose & Gold Tiered Wedding Cake',
    category: 'weednig cakes',
    price: 4500,
    description: 'A majestic three-tier wedding cake adorned with detailed sugar roses in shades of pink, white fondant draping, and golden detail work. Made to capture hearts.',
    rating: 5.0,
    reviewCount: 42,
    image: '/images/royal_wedding_cake.png',
    flavors: ['Vanilla', 'Red Velvet', 'Marble', 'Strawberry'],
    sizes: ['3lb', '4lb', '5lb'],
    isAvailable: true,
    isFeatured: true,
    discount: 0
  },
  {
    name: 'Classic Swirled Marble Cake',
    category: 'Cake',
    price: 1100,
    description: 'Moist marbled cake swirled with rich dark cocoa and aromatic vanilla sponge. A classic treat that pairs perfectly with afternoon tea.',
    rating: 4.6,
    reviewCount: 64,
    image: '',
    flavors: ['Marble'],
    sizes: ['1lb', '2lb'],
    isAvailable: true,
    isFeatured: false,
    discount: 0
  }
];

async function runSeeder() {
  try {
    console.log('Starting product showcase seeding...');
    
    // Clear existing products in Firestore
    console.log('Clearing existing product documents from Firestore...');
    const prodColRef = collection(db, 'products');
    const prodSnap = await getDocs(prodColRef);
    for (const docSnap of prodSnap.docs) {
      console.log(`Deleting product: ${docSnap.data().name} (${docSnap.id})`);
      await deleteDoc(doc(db, 'products', docSnap.id));
    }

    // Seed new products with image paths
    console.log('Seeding new beautiful products...');
    for (const prod of productsToSeed) {
      const newProduct = {
        ...prod,
        createdAt: new Date()
      };

      const docRef = await addDoc(prodColRef, newProduct);
      console.log(`Successfully added product: "${prod.name}" with ID: ${docRef.id}`);
    }

    console.log('Product showcase seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Seeding products failed:', error);
    process.exit(1);
  }
}

runSeeder();
