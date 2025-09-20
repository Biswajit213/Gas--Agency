// Firebase configuration and service for Gas Agency System
// Handles all Firebase operations including authentication, Firestore, and storage

// Firebase configuration object
// Gas Agency System Firebase Project Configuration
const firebaseConfig = {
    apiKey: "AIzaSyDQdle5gV9NYR9gi13kC1Sr-Fy_q4iI-r4",
    authDomain: "gas-agency-bddcb.firebaseapp.com",
    databaseURL: "https://gas-agency-bddcb-default-rtdb.firebaseio.com",
    projectId: "gas-agency-bddcb",
    storageBucket: "gas-agency-bddcb.firebasestorage.app",
    messagingSenderId: "305609680917",
    appId: "1:305609680917:web:16698f026230b00ec1c61c",
    measurementId: "G-59QYT0EJS5"
};

// Collection names for Firestore
const COLLECTIONS = {
    USERS: 'users',
    ADMINS: 'admins',
    BOOKINGS: 'bookings',
    NOTIFICATIONS: 'notifications',
    PAYMENTS: 'payments',
    SYSTEM_LOGS: 'systemLogs',
    CYLINDERS: 'cylinders'
};

// Firebase Service Class
class FirebaseService {
    constructor() {
        // Check if Logger is available, create fallback if not
        if (typeof Logger !== 'undefined') {
            this.logger = new Logger('FirebaseService');
        } else {
            console.warn('Logger not available, using console fallback');
            this.logger = {
                info: (msg, data) => console.log(`[INFO] ${msg}`, data || ''),
                error: (msg, error) => console.error(`[ERROR] ${msg}`, error || ''),
                warn: (msg, data) => console.warn(`[WARN] ${msg}`, data || ''),
                logAuth: (action, success, userType, error) => {
                    if (success) {
                        console.log(`[AUTH] ${action} successful`, { userType });
                    } else {
                        console.error(`[AUTH] ${action} failed`, error);
                    }
                },
                logFirebaseOperation: (operation, collection, success, error) => {
                    if (success) {
                        console.log(`[FIREBASE] ${operation} on ${collection} successful`);
                    } else {
                        console.error(`[FIREBASE] ${operation} on ${collection} failed`, error);
                    }
                }
            };
        }
        this.init();
    }

    init() {
        try {
            // Initialize Firebase
            if (!firebase.apps.length) {
                firebase.initializeApp(firebaseConfig);
                this.logger.info('Firebase initialized successfully');
            } else {
                this.logger.info('Firebase already initialized');
            }

            // Initialize services
            this.auth = firebase.auth();
            this.db = firebase.firestore();
            
            // Configure Firestore settings
            this.db.settings({
                cacheSizeBytes: firebase.firestore.CACHE_SIZE_UNLIMITED
            });

            // Enable offline persistence
            this.enableOfflinePersistence();

            this.logger.info('Firebase services initialized');
        } catch (error) {
            this.logger.error('Firebase initialization failed', error);
            throw error;
        }
    }

    async enableOfflinePersistence() {
        try {
            await this.db.enablePersistence();
            this.logger.info('Firestore offline persistence enabled');
        } catch (error) {
            if (error.code === 'failed-precondition') {
                this.logger.warn('Firestore persistence failed: Multiple tabs open');
            } else if (error.code === 'unimplemented') {
                this.logger.warn('Firestore persistence not supported in this browser');
            } else {
                this.logger.error('Firestore persistence error', error);
            }
        }
    }

    // Authentication methods
    async signUp(email, password, userData) {
        try {
            const userCredential = await this.auth.createUserWithEmailAndPassword(email, password);
            const user = userCredential.user;
            
            // Create user document in Firestore
            await this.db.collection(COLLECTIONS.USERS).doc(user.uid).set({
                ...userData,
                uid: user.uid,
                email: email,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
                isActive: true,
                cylindersAllocated: 12,
                cylindersUsed: 0
            });
            
            this.logger.logAuth('signup', true, 'user');
            return user;
        } catch (error) {
            this.logger.logAuth('signup', false, null, error);
            throw error;
        }
    }

    async signIn(email, password) {
        try {
            const userCredential = await this.auth.signInWithEmailAndPassword(email, password);
            this.logger.logAuth('signin', true);
            return userCredential.user;
        } catch (error) {
            this.logger.logAuth('signin', false, null, error);
            throw error;
        }
    }

    async signInWithGoogle() {
        try {
            const provider = new firebase.auth.GoogleAuthProvider();
            provider.addScope('profile');
            provider.addScope('email');
            const userCredential = await this.auth.signInWithPopup(provider);
            
            // Check if this is a new user
            const isNewUser = userCredential.additionalUserInfo.isNewUser;
            
            if (isNewUser) {
                // Create user document in Firestore for new Google sign-ins
                await this.db.collection(COLLECTIONS.USERS).doc(userCredential.user.uid).set({
                    uid: userCredential.user.uid,
                    email: userCredential.user.email,
                    fullName: userCredential.user.displayName || '',
                    photoURL: userCredential.user.photoURL || '',
                    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
                    isActive: true,
                    cylindersAllocated: 12,
                    cylindersUsed: 0,
                    authProvider: 'google'
                });
                this.logger.logAuth('google_signup', true, 'user');
            } else {
                this.logger.logAuth('google_signin', true, 'user');
            }
            
            return userCredential.user;
        } catch (error) {
            this.logger.logAuth('google_auth', false, null, error);
            throw error;
        }
    }

    async signOut() {
        try {
            await this.auth.signOut();
            this.logger.logAuth('signout', true);
        } catch (error) {
            this.logger.logAuth('signout', false, null, error);
            throw error;
        }
    }

    async resetPassword(email) {
        try {
            await this.auth.sendPasswordResetEmail(email);
            this.logger.info('Password reset email sent', { email });
        } catch (error) {
            this.logger.error('Password reset failed', error);
            throw error;
        }
    }

    // User management
    async getUserData(uid) {
        try {
            const doc = await this.db.collection(COLLECTIONS.USERS).doc(uid).get();
            if (doc.exists) {
                this.logger.logFirebaseOperation('read', COLLECTIONS.USERS, true);
                return { id: doc.id, ...doc.data() };
            } else {
                this.logger.warn('User document not found', { uid });
                return null;
            }
        } catch (error) {
            this.logger.logFirebaseOperation('read', COLLECTIONS.USERS, false, error);
            throw error;
        }
    }

    async updateUserData(uid, data) {
        try {
            // Use set with merge to create document if it doesn't exist
            await this.db.collection(COLLECTIONS.USERS).doc(uid).set({
                ...data,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            }, { merge: true });
            this.logger.logFirebaseOperation('update', COLLECTIONS.USERS, true);
        } catch (error) {
            this.logger.logFirebaseOperation('update', COLLECTIONS.USERS, false, error);
            throw error;
        }
    }

    // Booking management
    async createBooking(bookingData) {
        try {
            const docRef = await this.db.collection(COLLECTIONS.BOOKINGS).add({
                ...bookingData,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
                status: 'pending'
            });
            
            this.logger.logFirebaseOperation('create', COLLECTIONS.BOOKINGS, true);
            return docRef.id;
        } catch (error) {
            this.logger.logFirebaseOperation('create', COLLECTIONS.BOOKINGS, false, error);
            throw error;
        }
    }

    async getUserBookings(uid, limit = 10) {
        try {
            const snapshot = await this.db.collection(COLLECTIONS.BOOKINGS)
                .where('userId', '==', uid)
                .orderBy('createdAt', 'desc')
                .limit(limit)
                .get();
            
            const bookings = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            
            this.logger.logFirebaseOperation('query', COLLECTIONS.BOOKINGS, true);
            return bookings;
        } catch (error) {
            this.logger.logFirebaseOperation('query', COLLECTIONS.BOOKINGS, false, error);
            throw error;
        }
    }

    async updateBookingStatus(bookingId, status, adminNotes = null) {
        try {
            const updateData = {
                status,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            };
            
            if (adminNotes) {
                updateData.adminNotes = adminNotes;
            }
            
            await this.db.collection(COLLECTIONS.BOOKINGS).doc(bookingId).update(updateData);
            this.logger.logFirebaseOperation('update', COLLECTIONS.BOOKINGS, true);
        } catch (error) {
            this.logger.logFirebaseOperation('update', COLLECTIONS.BOOKINGS, false, error);
            throw error;
        }
    }

    async getBookingById(bookingId) {
        try {
            const doc = await this.db.collection(COLLECTIONS.BOOKINGS).doc(bookingId).get();
            
            if (doc.exists) {
                this.logger.logFirebaseOperation('read', COLLECTIONS.BOOKINGS, true);
                return { id: doc.id, ...doc.data() };
            }
            return null;
        } catch (error) {
            this.logger.logFirebaseOperation('read', COLLECTIONS.BOOKINGS, false, error);
            throw error;
        }
    }

    // Notification management
    async getActiveNotifications() {
        try {
            const snapshot = await this.db.collection(COLLECTIONS.NOTIFICATIONS)
                .where('isActive', '==', true)
                .orderBy('createdAt', 'desc')
                .get();
            
            const notifications = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            
            this.logger.logFirebaseOperation('query', COLLECTIONS.NOTIFICATIONS, true);
            return notifications;
        } catch (error) {
            this.logger.logFirebaseOperation('query', COLLECTIONS.NOTIFICATIONS, false, error);
            throw error;
        }
    }

    async createNotification(notificationData) {
        try {
            const docRef = await this.db.collection(COLLECTIONS.NOTIFICATIONS).add({
                ...notificationData,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                isActive: true
            });
            
            this.logger.logFirebaseOperation('create', COLLECTIONS.NOTIFICATIONS, true);
            return docRef.id;
        } catch (error) {
            this.logger.logFirebaseOperation('create', COLLECTIONS.NOTIFICATIONS, false, error);
            throw error;
        }
    }

    // Payment management
    async createPayment(paymentData) {
        try {
            const docRef = await this.db.collection(COLLECTIONS.PAYMENTS).add({
                ...paymentData,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
                status: paymentData.status || 'pending'
            });
            
            this.logger.logFirebaseOperation('create', COLLECTIONS.PAYMENTS, true);
            return docRef.id;
        } catch (error) {
            this.logger.logFirebaseOperation('create', COLLECTIONS.PAYMENTS, false, error);
            throw error;
        }
    }

    async updatePaymentStatus(paymentId, status, additionalData = {}) {
        try {
            await this.db.collection(COLLECTIONS.PAYMENTS).doc(paymentId).update({
                status,
                ...additionalData,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            
            this.logger.logFirebaseOperation('update', COLLECTIONS.PAYMENTS, true);
        } catch (error) {
            this.logger.logFirebaseOperation('update', COLLECTIONS.PAYMENTS, false, error);
            throw error;
        }
    }

    async getPaymentByBookingId(bookingId) {
        try {
            const snapshot = await this.db.collection(COLLECTIONS.PAYMENTS)
                .where('bookingId', '==', bookingId)
                .orderBy('createdAt', 'desc')
                .limit(1)
                .get();
            
            if (!snapshot.empty) {
                const doc = snapshot.docs[0];
                this.logger.logFirebaseOperation('query', COLLECTIONS.PAYMENTS, true);
                return { id: doc.id, ...doc.data() };
            }
            return null;
        } catch (error) {
            this.logger.logFirebaseOperation('query', COLLECTIONS.PAYMENTS, false, error);
            throw error;
        }
    }

    async getUserPayments(userId, limit = 10) {
        try {
            const snapshot = await this.db.collection(COLLECTIONS.PAYMENTS)
                .where('userId', '==', userId)
                .orderBy('createdAt', 'desc')
                .limit(limit)
                .get();
            
            const payments = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            
            this.logger.logFirebaseOperation('query', COLLECTIONS.PAYMENTS, true);
            return payments;
        } catch (error) {
            this.logger.logFirebaseOperation('query', COLLECTIONS.PAYMENTS, false, error);
            throw error;
        }
    }

    async getPaymentById(paymentId) {
        try {
            const doc = await this.db.collection(COLLECTIONS.PAYMENTS).doc(paymentId).get();
            
            if (doc.exists) {
                this.logger.logFirebaseOperation('read', COLLECTIONS.PAYMENTS, true);
                return { id: doc.id, ...doc.data() };
            }
            return null;
        } catch (error) {
            this.logger.logFirebaseOperation('read', COLLECTIONS.PAYMENTS, false, error);
            throw error;
        }
    }

    async createPaymentRefund(refundData) {
        try {
            const docRef = await this.db.collection('payment_refunds').add({
                ...refundData,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                status: 'pending'
            });
            
            this.logger.logFirebaseOperation('create', 'payment_refunds', true);
            return docRef.id;
        } catch (error) {
            this.logger.logFirebaseOperation('create', 'payment_refunds', false, error);
            throw error;
        }
    }

    // System logging
    async logToFirestore(logData) {
        try {
            await this.db.collection(COLLECTIONS.SYSTEM_LOGS).add({
                ...logData,
                timestamp: firebase.firestore.FieldValue.serverTimestamp()
            });
        } catch (error) {
            console.error('Failed to log to Firestore:', error);
        }
    }

    // Real-time listeners
    onAuthStateChanged(callback) {
        return this.auth.onAuthStateChanged(callback);
    }

    onUserBookingsChanged(uid, callback) {
        return this.db.collection(COLLECTIONS.BOOKINGS)
            .where('userId', '==', uid)
            .orderBy('createdAt', 'desc')
            .onSnapshot(callback);
    }

    onNotificationsChanged(callback) {
        return this.db.collection(COLLECTIONS.NOTIFICATIONS)
            .where('isActive', '==', true)
            .orderBy('createdAt', 'desc')
            .onSnapshot(callback);
    }

    onPaymentStatusChanged(paymentId, callback) {
        return this.db.collection(COLLECTIONS.PAYMENTS)
            .doc(paymentId)
            .onSnapshot(callback);
    }

    // Utility methods
    getServerTimestamp() {
        return firebase.firestore.FieldValue.serverTimestamp();
    }

    getFieldValue() {
        return firebase.firestore.FieldValue;
    }

    // Batch operations
    createBatch() {
        return this.db.batch();
    }

    async commitBatch(batch) {
        try {
            await batch.commit();
            this.logger.info('Batch operation completed successfully');
        } catch (error) {
            this.logger.error('Batch operation failed', error);
            throw error;
        }
    }
}

// Enhanced Firebase service initialization with retry mechanism
function initializeFirebaseService() {
    try {
        // Check if Firebase SDK is available
        if (typeof firebase === 'undefined') {
            throw new Error('Firebase SDK not loaded');
        }

        // Check if Logger is available
        if (typeof Logger === 'undefined') {
            console.warn('Logger not available, Firebase service will use console fallback');
        }

        window.firebaseService = new FirebaseService();
        console.log('✅ Firebase service initialized successfully');
        return true;
    } catch (error) {
        console.error('❌ Failed to initialize Firebase service:', error);

        // Create a comprehensive fallback object
        window.firebaseService = {
            // Authentication methods
            signIn: (email, password) => {
                console.error('Firebase not initialized - cannot sign in');
                return Promise.reject(new Error('Firebase authentication service not available. Please refresh the page.'));
            },
            signUp: (email, password, userData) => {
                console.error('Firebase not initialized - cannot sign up');
                return Promise.reject(new Error('Firebase authentication service not available. Please refresh the page.'));
            },
            signOut: () => {
                console.error('Firebase not initialized - cannot sign out');
                return Promise.reject(new Error('Firebase authentication service not available. Please refresh the page.'));
            },
            resetPassword: (email) => {
                console.error('Firebase not initialized - cannot reset password');
                return Promise.reject(new Error('Firebase authentication service not available. Please refresh the page.'));
            },

            // User management
            getUserData: (uid) => {
                console.error('Firebase not initialized - cannot get user data');
                return Promise.reject(new Error('Firebase database service not available. Please refresh the page.'));
            },
            updateUserData: (uid, data) => {
                console.error('Firebase not initialized - cannot update user data');
                return Promise.reject(new Error('Firebase database service not available. Please refresh the page.'));
            },

            // Auth state listener
            onAuthStateChanged: (callback) => {
                console.error('Firebase not initialized - cannot listen to auth state');
                // Call callback with null to indicate no user
                if (typeof callback === 'function') {
                    callback(null);
                }
                return () => {}; // Return empty unsubscribe function
            },

            // Utility methods
            getServerTimestamp: () => {
                console.error('Firebase not initialized - cannot get server timestamp');
                return new Date();
            },

            // Status check
            isInitialized: () => false,
            getInitializationError: () => error.message || 'Firebase initialization failed'
        };

        return false;
    }
}

// Try to initialize immediately if Firebase is already loaded
if (typeof firebase !== 'undefined') {
    initializeFirebaseService();
} else {
    // Wait for Firebase to load
    let attempts = 0;
    const maxAttempts = 10;

    const checkFirebaseLoaded = () => {
        attempts++;
        console.log(`Waiting for Firebase SDK to load... (${attempts}/${maxAttempts})`);

        if (typeof firebase !== 'undefined') {
            console.log('Firebase SDK loaded, initializing service...');
            initializeFirebaseService();
        } else if (attempts < maxAttempts) {
            setTimeout(checkFirebaseLoaded, 500);
        } else {
            console.error('Firebase SDK failed to load after maximum attempts');
            initializeFirebaseService(); // This will create the fallback
        }
    };

    // Start checking after a short delay
    setTimeout(checkFirebaseLoaded, 100);
}

// Make initialization function available globally for manual retry
window.initializeFirebaseService = initializeFirebaseService;

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { FirebaseService, COLLECTIONS, firebaseConfig };
}
