import { initializeApp } from 'firebase/app';
import { getDatabase, ref, set } from 'firebase/database';

// Initialize Firebase with your project configuration
const firebaseConfig = {
    apiKey: "AIzaSyBakOb0_KMUb-rBVQsdTyKclbWxe5GrI1I",
    authDomain: "ice-cream-shop-49d31.firebaseapp.com",
    projectId: "ice-cream-shop-49d31",
    storageBucket: "ice-cream-shop-49d31.firebasestorage.app",
    messagingSenderId: "322646310973",
    appId: "1:322646310973:web:5b5d2b01e9a074da9f2a54",
    measurementId: "G-Q2J9CCTTXE"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

const flavors = {
    'flavor1': {
        name: 'Strawberry Bliss',
        description: 'Freshly picked strawberries blended into creamy perfection.',
        price: 5.50,
        imgSrc: 'assets/strawberry.png'
    },
    'flavor2': {
        name: 'Mint Choco Chip',
        description: 'Refreshing mint infused with dark Belgian chocolate chips.',
        price: 5.50,
        imgSrc: 'assets/mint.png'
    },
    'flavor3': {
        name: 'Mango Sorbet',
        description: 'A tropical dairy-free delight made with ripe Alphonso mangoes.',
        price: 6.00,
        imgSrc: 'assets/mango.png'
    }
};

async function seed() {
    console.log('Starting migration to Realtime Database...');
    try {
        await set(ref(db, 'flavors'), flavors);
        console.log('Seeding complete!');
    } catch (e) {
        console.error("Error seeding database: ", e);
    }
    process.exit(0);
}

seed();
