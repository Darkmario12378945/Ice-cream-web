import { initializeApp } from 'firebase/app';
import { getDatabase, ref, get, child, push, serverTimestamp } from 'firebase/database';
import { getAnalytics } from "firebase/analytics";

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

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const analytics = getAnalytics(app);

document.addEventListener('DOMContentLoaded', () => {
    // 1. Navbar Scroll Effect
    const navbar = document.querySelector('.navbar');

    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    });

    // 2. Smooth Scrolling for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();

            const targetId = this.getAttribute('href');
            if (targetId === '#') return;

            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                targetElement.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });

    // 3. Cart State Management
    let cart = []; // Array to store cart items
    let discountApplied = false; // Coupon state

    // Cart Elements
    const cartCountElement = document.querySelector('.cart-count');
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toast-message');

    // Modal Elements
    const cartIcon = document.getElementById('cart-icon');
    const cartModal = document.getElementById('cart-modal');
    const closeCartBtn = document.getElementById('close-cart-btn');
    const cartItemsContainer = document.getElementById('cart-items-container');
    const cartTotalItems = document.getElementById('cart-total-items');
    const cartTotalPrice = document.getElementById('cart-total-price');
    const checkoutBtn = document.getElementById('checkout-btn');

    // Coupon Elements
    const couponInput = document.getElementById('coupon-input');
    const applyCouponBtn = document.getElementById('apply-coupon-btn');
    const discountLine = document.getElementById('discount-line');
    const cartDiscountAmount = document.getElementById('cart-discount-amount');

    // Fetch Flavors from Realtime Database
    async function fetchFlavors() {
        try {
            const dbRef = ref(db);
            const snapshot = await get(child(dbRef, `flavors`));

            if (snapshot.exists()) {
                const data = snapshot.val();
                // Realtime DB returns an object of objects usually, 
                // but if seeded as an array, it might be an array.
                const flavors = Array.isArray(data) ? data : Object.keys(data).map(key => ({
                    id: key,
                    ...data[key]
                }));
                renderFlavorGrid(flavors);
            } else {
                console.log("No flavors found in database.");
            }
        } catch (error) {
            console.error('Error fetching flavors:', error);
        }
    }

    function renderFlavorGrid(flavors) {
        const flavorGrid = document.querySelector('.flavor-grid');
        flavorGrid.innerHTML = ''; // Clear existing static cards

        flavors.forEach(flavor => {
            const card = document.createElement('div');
            card.className = 'flavor-card glass';
            card.innerHTML = `
                <div class="card-img-wrapper">
                    <img src="${flavor.imgSrc}" alt="${flavor.name}">
                </div>
                <div class="card-info">
                    <h3>${flavor.name}</h3>
                    <p class="desc">${flavor.description}</p>
                    <div class="card-bottom">
                        <span class="price">$${flavor.price.toFixed(2)}</span>
                        <button class="add-to-cart-btn" data-flavor="${flavor.name}" data-price="${flavor.price}"><i
                                class="fa-solid fa-plus"></i></button>
                    </div>
                </div>
            `;
            flavorGrid.appendChild(card);
        });

        // Re-attach event listeners to new buttons
        attachAddToCartListeners();
    }

    // Helper: Show Toast
    function showToast(message) {
        toastMessage.textContent = message;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 3000);
    }

    // Helper: Format price
    function formatPrice(price) {
        return `$${price.toFixed(2)}`;
    }

    // Update the UI Cart Count and Modal total
    function updateCartUI() {
        const totalItems = cart.reduce((acc, item) => acc + item.quantity, 0);
        let totalPrice = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);

        // Calculate Discount
        let discount = 0;
        if (discountApplied) {
            discount = totalPrice * 0.20; // 20% discount
            discountLine.style.display = 'flex';
            cartDiscountAmount.textContent = `-${formatPrice(discount)}`;
        } else {
            discountLine.style.display = 'none';
        }

        const finalPrice = totalPrice - discount;

        // Update bubble count
        cartCountElement.textContent = totalItems;

        // Update modal summary
        cartTotalItems.textContent = totalItems;
        cartTotalPrice.textContent = formatPrice(finalPrice >= 0 ? finalPrice : 0);

        // Handle empty/filled state visual shifts
        if (cart.length === 0) {
            cartItemsContainer.innerHTML = '<div class="empty-cart-message" id="empty-cart-msg">Your basket is empty.</div>';
            checkoutBtn.disabled = true;
            discountApplied = false; // Reset discount
            if (couponInput) couponInput.value = '';
        } else {
            checkoutBtn.disabled = false;
        }
    }

    // Render cart items in the modal
    function renderCartItems() {
        if (cart.length === 0) {
            updateCartUI();
            return;
        }

        cartItemsContainer.innerHTML = ''; // Clear container

        cart.forEach((item, index) => {
            const itemElement = document.createElement('div');
            itemElement.className = 'cart-item';
            itemElement.innerHTML = `
                <img src="${item.imgSrc}" alt="${item.name}" class="cart-item-img">
                <div class="cart-item-details">
                    <div class="cart-item-title">${item.name}</div>
                    <div class="cart-item-price">${formatPrice(item.price)}</div>
                </div>
                <div class="cart-item-actions">
                    <button class="qty-btn dec-btn" data-index="${index}"><i class="fa-solid fa-minus"></i></button>
                    <span class="cart-item-qty">${item.quantity}</span>
                    <button class="qty-btn inc-btn" data-index="${index}"><i class="fa-solid fa-plus"></i></button>
                    <button class="remove-btn" data-index="${index}"><i class="fa-solid fa-trash"></i></button>
                </div>
            `;
            cartItemsContainer.appendChild(itemElement);
        });

        // Add event listeners to newly rendered buttons
        const decButtons = document.querySelectorAll('.dec-btn');
        const incButtons = document.querySelectorAll('.inc-btn');
        const removeButtons = document.querySelectorAll('.remove-btn');

        decButtons.forEach(btn => btn.addEventListener('click', handleDecreaseQty));
        incButtons.forEach(btn => btn.addEventListener('click', handleIncreaseQty));
        removeButtons.forEach(btn => btn.addEventListener('click', handleRemoveItem));

        updateCartUI();
    }

    // Cart Handlers
    function handleDecreaseQty(e) {
        const index = e.currentTarget.getAttribute('data-index');
        if (cart[index].quantity > 1) {
            cart[index].quantity--;
        } else {
            cart.splice(index, 1); // remove if qty becomes 0
        }
        renderCartItems();
    }

    function handleIncreaseQty(e) {
        const index = e.currentTarget.getAttribute('data-index');
        cart[index].quantity++;
        renderCartItems();
    }

    function handleRemoveItem(e) {
        const index = e.currentTarget.getAttribute('data-index');
        cart.splice(index, 1);
        renderCartItems();
    }

    // Add to cart click event
    function attachAddToCartListeners() {
        const addToCartButtons = document.querySelectorAll('.add-to-cart-btn');
        addToCartButtons.forEach(button => {
            button.addEventListener('click', (e) => {
                // Button animation
                const btn = e.currentTarget;
                btn.style.transform = 'scale(0.9)';
                setTimeout(() => btn.style.transform = '', 150);

                // Icon animation
                cartIcon.classList.remove('floating-small');
                void cartIcon.offsetWidth; // trigger reflow
                cartIcon.classList.add('floating-small');

                // Gather item info relative to the card
                const card = btn.closest('.flavor-card');
                const flavorName = btn.getAttribute('data-flavor');
                const price = parseFloat(btn.getAttribute('data-price'));
                const imgSrc = card.querySelector('img').src;

                // Check if exists
                const existingItem = cart.find(item => item.name === flavorName);
                if (existingItem) {
                    existingItem.quantity += 1;
                } else {
                    cart.push({
                        name: flavorName,
                        price: price,
                        quantity: 1,
                        imgSrc: imgSrc
                    });
                }

                updateCartUI();
                showToast(`${flavorName} added to cart!`);
            });
        });
    }

    // Start by fetching flavors
    fetchFlavors();

    // 4. Modal Open/Close Logic
    cartIcon.addEventListener('click', () => {
        renderCartItems(); // Render latest state before showing
        cartModal.classList.add('active');
        document.body.style.overflow = 'hidden'; // Prevent background scrolling
    });

    closeCartBtn.addEventListener('click', () => {
        cartModal.classList.remove('active');
        document.body.style.overflow = '';
    });

    // Close when clicking outside content
    cartModal.addEventListener('click', (e) => {
        if (e.target === cartModal) {
            cartModal.classList.remove('active');
            document.body.style.overflow = '';
        }
    });

    // 4.b Checkout Submission (Realtime Database)
    checkoutBtn.addEventListener('click', async () => {
        const totalItems = cart.reduce((acc, item) => acc + item.quantity, 0);
        let totalPrice = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
        if (discountApplied) totalPrice *= 0.8;

        const orderData = {
            items: cart.map(item => ({
                name: item.name,
                quantity: item.quantity,
                price: item.price
            })),
            totalPrice: totalPrice,
            totalItems: totalItems,
            createdAt: serverTimestamp()
        };

        try {
            checkoutBtn.disabled = true;
            checkoutBtn.textContent = 'Processing...';

            const ordersRef = ref(db, 'orders');
            const newOrderRef = push(ordersRef);
            await set(newOrderRef, orderData);

            showToast(`Order #${newOrderRef.key.substring(0, 5)} placed! 🍦`);
            cart = []; // Clear cart
            updateCartUI();
            setTimeout(() => {
                cartModal.classList.remove('active');
                document.body.style.overflow = '';
            }, 1500);
        } catch (error) {
            console.error('Checkout error:', error);
            showToast('Error connecting to Firebase.');
        } finally {
            checkoutBtn.disabled = false;
            checkoutBtn.textContent = 'Proceed to Checkout';
        }
    });

    // 5. Coupon Application Logic
    if (applyCouponBtn && couponInput) {
        applyCouponBtn.addEventListener('click', () => {
            const code = couponInput.value.trim().toUpperCase();
            if (code === 'SUMMERVIBES') {
                if (!discountApplied && cart.length > 0) {
                    discountApplied = true;
                    updateCartUI();
                    showToast('Coupon SUMMERVIBES applied! 20% off.');
                    triggerColorBurst();
                } else if (cart.length === 0) {
                    showToast('Add items to cart first.');
                } else {
                    showToast('Coupon already applied.');
                }
            } else {
                showToast('Invalid coupon code.');
            }
        });

        // Listen for user clearing the input
        couponInput.addEventListener('input', (e) => {
            // If they are clearing the code or entering a different one, remove the current discount
            if (discountApplied && e.target.value.trim().toUpperCase() !== 'SUMMERVIBES') {
                discountApplied = false;
                updateCartUI();
                showToast('Coupon removed.');
            }
        });
    }

    // 5.b Banner Offer Logic
    const bannerBtn = document.querySelector('.banner-btn');
    if (bannerBtn && couponInput && applyCouponBtn) {
        bannerBtn.addEventListener('click', () => {
            couponInput.value = 'SUMMERVIBES';
            if (cart.length > 0) {
                applyCouponBtn.click(); // Automate the click if items exist
            } else {
                showToast('Add items to cart first to use the coupon!');
            }
        });
    }

    // 6. Color Burst Animation
    function triggerColorBurst() {
        const colors = ['#ff6b81', '#a29bfe', '#55efc4', '#ffeaa7', '#ff4757', '#0984e3', '#fdcb6e'];
        const burstContainer = document.createElement('div');
        burstContainer.id = 'color-burst-container';
        document.body.appendChild(burstContainer);

        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;

        // Increased particle count for a bigger explosion
        for (let i = 0; i < 150; i++) {
            const particle = document.createElement('div');
            particle.classList.add('particle');

            // Random color
            particle.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];

            // Position at center
            particle.style.left = `${cx}px`;
            particle.style.top = `${cy}px`;

            // Random destination - Increased distance
            const angle = Math.random() * Math.PI * 2;
            const distance = Math.random() * 800 + 200; // Increased radius
            const tx = Math.cos(angle) * distance;
            const ty = Math.sin(angle) * distance;

            // Randomly vary the speed slightly - Increased duration
            const duration = Math.random() * 2 + 1.5; // 1.5s to 3.5s
            particle.style.animation = `burst ${duration}s cubic-bezier(0.1, 0.8, 0.3, 1) forwards`;

            particle.style.setProperty('--tx', `${tx}px`);
            particle.style.setProperty('--ty', `${ty}px`);

            burstContainer.appendChild(particle);
        }

        // Cleanup after animation finishes
        setTimeout(() => {
            if (burstContainer.parentNode) {
                burstContainer.remove();
            }
        }, 4000); // 4 seconds to ensure all particles finish
    }

    // 7. Hero Image Interactive Effect 
    const heroSection = document.querySelector('.hero');
    const heroImage = document.getElementById('hero-main-img');

    if (heroSection && heroImage) {
        heroSection.addEventListener('mousemove', (e) => {
            const xAxis = (window.innerWidth / 2 - e.pageX) / 25;
            const yAxis = (window.innerHeight / 2 - e.pageY) / 25;
            heroImage.style.transform = `rotateY(${xAxis}deg) rotateX(${yAxis}deg)`;
        });

        heroSection.addEventListener('mouseleave', () => {
            heroImage.style.transform = `rotateY(0deg) rotateX(0deg)`;
        });
    }
});
