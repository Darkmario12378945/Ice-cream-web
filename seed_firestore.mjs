import { initializeApp } from 'firebase/app';
import { getFirestore, collection, addDoc } from 'firebase/firestore';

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
const db = getFirestore(app);

const flavors = [
    {
        name: 'Strawberry Bliss',
        description: 'Freshly picked strawberries blended into creamy perfection.',
        price: 5.50,
        imgSrc: 'assets/strawberry.png'
    },
    {
        name: 'Mint Choco Chip',
        description: 'Refreshing mint infused with dark Belgian chocolate chips.',
        price: 5.50,
        imgSrc: 'assets/mint.png'
    },
    {
        name: 'Mango Sorbet',
        description: 'A tropical dairy-free delight made with ripe Alphonso mangoes.',
        price: 6.00,
        imgSrc: 'assets/mango.png'
    }
];

async function seed() {
    console.log('Starting migration to Firestore...');
    for (const flavor of flavors) {
        try {
            const docRef = await addDoc(collection(db, "flavors"), flavor);
            console.log(`Added ${flavor.name} with ID: ${docRef.id}`);
        } catch (e) {
            console.error("Error adding document: ", e);
        }
    }
    console.log('Seeding complete!');
    process.exit(0);
}

seed();
