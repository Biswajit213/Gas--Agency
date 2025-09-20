// Authentication system for Gas Agency System
// Handles user registration, login, logout, and session management

class AuthSystem {
    constructor() {
        this.logger = new Logger('AuthSystem');
        this.currentUser = null;
        this.authStateListeners = [];
        this.init();
    }

    init() {
        // Listen for authentication state changes
        if (typeof firebaseService !== 'undefined') {
            firebaseService.onAuthStateChanged((user) => {
                this.handleAuthStateChange(user);
            });
        }
    }

    async handleAuthStateChange(user) {
        this.currentUser = user;
        
        if (user) {
            // User is signed in
            this.logger.info('User authenticated', { uid: user.uid, email: user.email });
            
            // Get user data from Firestore
            try {
                const userData = await firebaseService.getUserData(user.uid);
                if (userData) {
                    localStorage.setItem('userData', JSON.stringify(userData));
                    localStorage.setItem('userType', 'user');
                } else {
                    // Check if user is admin
                    const adminData = await this.checkAdminStatus(user.uid);
                    if (adminData) {
                        localStorage.setItem('userData', JSON.stringify(adminData));
                        localStorage.setItem('userType', 'admin');
                    }
                }
            } catch (error) {
                this.logger.error('Failed to get user data', error);
            }
        } else {
            // User is signed out
            this.logger.info('User signed out');
            localStorage.removeItem('userData');
            localStorage.removeItem('userType');
            localStorage.removeItem('authToken');
        }

        // Notify listeners
        this.authStateListeners.forEach(listener => listener(user));
    }

    async checkAdminStatus(uid) {
        try {
            const doc = await firebaseService.db.collection('admins').doc(uid).get();
            return doc.exists ? { id: doc.id, ...doc.data() } : null;
        } catch (error) {
            this.logger.error('Failed to check admin status', error);
            return null;
        }
    }

    onAuthStateChanged(callback) {
        this.authStateListeners.push(callback);
    }

    getCurrentUser() {
        return this.currentUser;
    }

    isAuthenticated() {
        return this.currentUser !== null;
    }

    getUserType() {
        return localStorage.getItem('userType') || null;
    }

    async signUp(userData) {
        try {
            const { email, password, ...profileData } = userData;
            const user = await firebaseService.signUp(email, password, profileData);
            
            // Send verification email
            await user.sendEmailVerification();
            
            this.logger.info('User registered successfully', { uid: user.uid });
            return user;
        } catch (error) {
            this.logger.error('Registration failed', error);
            throw this.handleAuthError(error);
        }
    }

    async signIn(email, password) {
        try {
            const user = await firebaseService.signIn(email, password);
            
            // Check if email is verified
            if (!user.emailVerified) {
                throw new Error('Please verify your email before signing in');
            }
            
            this.logger.info('User signed in successfully', { uid: user.uid });
            return user;
        } catch (error) {
            this.logger.error('Sign in failed', error);
            throw this.handleAuthError(error);
        }
    }

    async signOut() {
        try {
            await firebaseService.signOut();
            this.logger.info('User signed out successfully');
        } catch (error) {
            this.logger.error('Sign out failed', error);
            throw this.handleAuthError(error);
        }
    }

    async adminSignIn(email, password, adminCode) {
        try {
            // Verify admin code first
            if (!this.verifyAdminCode(adminCode)) {
                throw new Error('Invalid admin access code');
            }

            const user = await firebaseService.signIn(email, password);
            
            // Check if user is admin
            const adminData = await this.checkAdminStatus(user.uid);
            if (!adminData) {
                await firebaseService.signOut();
                throw new Error('Access denied. Not an authorized administrator');
            }
            
            this.logger.info('Admin signed in successfully', { uid: user.uid });
            return user;
        } catch (error) {
            this.logger.error('Admin sign in failed', error);
            throw this.handleAuthError(error);
        }
    }

    verifyAdminCode(code) {
        // In production, this should be more secure
        const validCodes = ['ADMIN2024', 'GASADMIN', 'SUPERUSER'];
        return validCodes.includes(code.toUpperCase());
    }

    async resetPassword(email) {
        try {
            await firebaseService.auth.sendPasswordResetEmail(email);
            this.logger.info('Password reset email sent', { email });
        } catch (error) {
            this.logger.error('Password reset failed', error);
            throw this.handleAuthError(error);
        }
    }

    handleAuthError(error) {
        const errorMessages = {
            'auth/user-not-found': 'No account found with this email address',
            'auth/wrong-password': 'Incorrect password',
            'auth/email-already-in-use': 'An account with this email already exists',
            'auth/weak-password': 'Password should be at least 6 characters',
            'auth/invalid-email': 'Invalid email address',
            'auth/too-many-requests': 'Too many failed attempts. Please try again later',
            'auth/network-request-failed': 'Network error. Please check your connection',
            'auth/user-disabled': 'This account has been disabled'
        };

        const message = errorMessages[error.code] || error.message || 'An error occurred';
        return new Error(message);
    }

    // Utility methods for form validation
    validateEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    validatePassword(password) {
        return {
            isValid: password.length >= 6,
            strength: this.getPasswordStrength(password)
        };
    }

    getPasswordStrength(password) {
        let score = 0;
        
        if (password.length >= 8) score++;
        if (/[a-z]/.test(password)) score++;
        if (/[A-Z]/.test(password)) score++;
        if (/[0-9]/.test(password)) score++;
        if (/[^A-Za-z0-9]/.test(password)) score++;
        
        if (score < 2) return 'weak';
        if (score < 4) return 'medium';
        return 'strong';
    }

    validatePhone(phone) {
        const phoneRegex = /^[+]?[\d\s\-\(\)]{10,}$/;
        return phoneRegex.test(phone);
    }

    validatePincode(pincode) {
        const pincodeRegex = /^[0-9]{6}$/;
        return pincodeRegex.test(pincode);
    }
}

// Login Page Class
class LoginPage {
    constructor() {
        this.authSystem = new AuthSystem();
        this.logger = new Logger('LoginPage');
        this.init();
    }

    init() {
        this.bindEvents();
        this.checkRedirect();
    }

    bindEvents() {
        const loginForm = document.getElementById('loginForm');
        const togglePassword = document.getElementById('togglePassword');
        const googleSignInBtn = document.getElementById('googleSignInBtn');

        if (loginForm) {
            loginForm.addEventListener('submit', (e) => this.handleLogin(e));
        }

        if (togglePassword) {
            togglePassword.addEventListener('click', () => this.togglePasswordVisibility());
        }
        
        if (googleSignInBtn) {
            googleSignInBtn.addEventListener('click', () => this.handleGoogleSignIn());
        }
    }

    async handleLogin(e) {
        e.preventDefault();
        
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        const rememberMe = document.getElementById('rememberMe').checked;

        if (!this.validateForm(email, password)) {
            return;
        }

        try {
            this.showLoading(true);
            await this.authSystem.signIn(email, password);
            
            if (rememberMe) {
                localStorage.setItem('rememberMe', 'true');
            }
            
            // Show success modal
            this.showLoginSuccessModal();
            
            // Redirect after showing modal
            setTimeout(() => {
                window.location.href = 'user-dashboard.html';
            }, 2000);
            
        } catch (error) {
            this.showError(error.message);
        } finally {
            this.showLoading(false);
        }
    }
    
    async handleGoogleSignIn() {
        try {
            this.showLoading(true);
            
            // Sign in with Google
            const user = await firebaseService.signInWithGoogle();
            
            // Show success modal
            this.showLoginSuccessModal();
            
            // Redirect after showing modal
            setTimeout(() => {
                window.location.href = 'user-dashboard.html';
            }, 2000);
            
        } catch (error) {
            this.showError(error.message);
        } finally {
            this.showLoading(false);
        }
    }

    validateForm(email, password) {
        let isValid = true;

        if (!email) {
            this.showFieldError('email', 'Email is required');
            isValid = false;
        } else if (!this.authSystem.validateEmail(email)) {
            this.showFieldError('email', 'Invalid email format');
            isValid = false;
        }

        if (!password) {
            this.showFieldError('password', 'Password is required');
            isValid = false;
        }

        return isValid;
    }

    togglePasswordVisibility() {
        const passwordInput = document.getElementById('password');
        const toggleIcon = document.querySelector('#togglePassword i');
        
        if (passwordInput.type === 'password') {
            passwordInput.type = 'text';
            toggleIcon.className = 'fas fa-eye-slash';
        } else {
            passwordInput.type = 'password';
            toggleIcon.className = 'fas fa-eye';
        }
    }

    checkRedirect() {
        // Check if user is already authenticated
        this.authSystem.onAuthStateChanged((user) => {
            if (user) {
                const userType = this.authSystem.getUserType();
                if (userType === 'admin') {
                    window.location.href = 'admin-dashboard.html';
                } else {
                    window.location.href = 'user-dashboard.html';
                }
            }
        });
    }

    showFieldError(fieldId, message) {
        const field = document.getElementById(fieldId);
        const existingError = field.parentNode.querySelector('.error-message');
        
        if (existingError) {
            existingError.remove();
        }
        
        field.classList.add('error');
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${message}`;
        field.parentNode.appendChild(errorDiv);
    }

    showError(message) {
        this.showAlert(message, 'error');
    }

    showSuccess(message) {
        this.showAlert(message, 'success');
    }

    showAlert(message, type) {
        const alertDiv = document.createElement('div');
        alertDiv.className = `alert alert-${type}`;
        alertDiv.textContent = message;
        
        const container = document.querySelector('.auth-card');
        container.insertBefore(alertDiv, container.firstChild);
        
        setTimeout(() => {
            alertDiv.remove();
        }, 5000);
    }

    showLoginSuccessModal() {
        const modal = document.getElementById('loginSuccessModal');
        
        if (modal) {
            modal.classList.remove('hidden');
            document.body.style.overflow = 'hidden';
            
            // Add celebration effect
            this.addCelebrationEffect();
            
            this.logger.info('Login success modal displayed');
        }
    }

    addCelebrationEffect() {
        // Add confetti or celebration animation
        const celebrationContainer = document.createElement('div');
        celebrationContainer.className = 'celebration-container';
        celebrationContainer.innerHTML = `
            <div class="confetti">🎉</div>
            <div class="confetti">✨</div>
            <div class="confetti">🎊</div>
        `;
        
        document.body.appendChild(celebrationContainer);
        
        // Remove celebration after animation
        setTimeout(() => {
            if (celebrationContainer.parentNode) {
                celebrationContainer.parentNode.removeChild(celebrationContainer);
            }
        }, 2000);
    }

    showLoading(show) {
        const spinner = document.getElementById('loading-spinner');
        const loginBtn = document.getElementById('loginBtn');
        
        if (show) {
            spinner.classList.remove('hidden');
            loginBtn.disabled = true;
            loginBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing in...';
        } else {
            spinner.classList.add('hidden');
            loginBtn.disabled = false;
            loginBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Login';
        }
    }
}

// Register Page Class
class RegisterPage {
    constructor() {
        this.authSystem = new AuthSystem();
        this.logger = new Logger('RegisterPage');
        this.init();
    }

    init() {
        this.bindEvents();
        this.checkRedirect();
        this.initializeModal();
    }

    bindEvents() {
        const registerForm = document.getElementById('registerForm');
        const togglePassword = document.getElementById('togglePassword');
        const toggleConfirmPassword = document.getElementById('toggleConfirmPassword');
        const passwordInput = document.getElementById('password');
        const googleSignInBtn = document.getElementById('googleSignInBtn');

        if (registerForm) {
            registerForm.addEventListener('submit', (e) => this.handleRegister(e));
        }

        if (togglePassword) {
            togglePassword.addEventListener('click', () => this.togglePasswordVisibility('password'));
        }

        if (toggleConfirmPassword) {
            toggleConfirmPassword.addEventListener('click', () => this.togglePasswordVisibility('confirmPassword'));
        }

        if (passwordInput) {
            passwordInput.addEventListener('input', () => this.updatePasswordStrength());
        }
        
        if (googleSignInBtn) {
            googleSignInBtn.addEventListener('click', () => this.handleGoogleSignIn());
        }
    }

    initializeModal() {
        const goToLoginBtn = document.getElementById('goToLoginBtn');
        const closeModalBtn = document.getElementById('closeModalBtn');
        const modalOverlay = document.querySelector('.modal-overlay');

        if (goToLoginBtn) {
            goToLoginBtn.addEventListener('click', () => {
                this.hideSuccessModal();
                window.location.href = 'login.html';
            });
        }

        if (closeModalBtn) {
            closeModalBtn.addEventListener('click', () => this.hideSuccessModal());
        }

        if (modalOverlay) {
            modalOverlay.addEventListener('click', () => this.hideSuccessModal());
        }

        // Close modal on Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.hideSuccessModal();
            }
        });
    }

    async handleRegister(e) {
        e.preventDefault();

        const formData = new FormData(e.target);
        const userData = Object.fromEntries(formData.entries());

        if (!this.validateForm(userData)) {
            return;
        }

        try {
            this.showLoading(true);

            const registrationData = {
                email: userData.email,
                password: userData.password,
                fullName: `${userData.firstName} ${userData.lastName}`,
                phone: userData.phone,
                address: `${userData.address}, ${userData.city} - ${userData.pincode}`,
                city: userData.city,
                pincode: userData.pincode,
                subscribeNewsletter: userData.subscribeNewsletter === 'on'
            };

            await this.authSystem.signUp(registrationData);

            // Show success modal instead of simple alert
            this.showSuccessModal(registrationData);

        } catch (error) {
            this.showError(error.message);
        } finally {
            this.showLoading(false);
        }
    }
    
    async handleGoogleSignIn() {
        try {
            this.showLoading(true);
            
            // Sign in with Google
            const user = await firebaseService.signInWithGoogle();
            
            // Show success modal
            this.showSuccessModal();
            
            // Redirect after showing modal
            setTimeout(() => {
                window.location.href = 'user-dashboard.html';
            }, 2000);
            
        } catch (error) {
            this.showError(error.message);
        } finally {
            this.showLoading(false);
        }
    }

    validateForm(userData) {
        let isValid = true;

        // Clear previous errors
        document.querySelectorAll('.error-message').forEach(el => el.remove());
        document.querySelectorAll('.form-input').forEach(el => el.classList.remove('error'));

        // Validate required fields
        const requiredFields = ['firstName', 'lastName', 'email', 'phone', 'address', 'city', 'pincode', 'password', 'confirmPassword'];

        requiredFields.forEach(field => {
            if (!userData[field] || userData[field].trim() === '') {
                this.showFieldError(field, `${this.getFieldLabel(field)} is required`);
                isValid = false;
            }
        });

        // Email validation
        if (userData.email && !this.authSystem.validateEmail(userData.email)) {
            this.showFieldError('email', 'Invalid email format');
            isValid = false;
        }

        // Phone validation
        if (userData.phone && !this.authSystem.validatePhone(userData.phone)) {
            this.showFieldError('phone', 'Invalid phone number');
            isValid = false;
        }

        // Pincode validation
        if (userData.pincode && !this.authSystem.validatePincode(userData.pincode)) {
            this.showFieldError('pincode', 'Pincode must be 6 digits');
            isValid = false;
        }

        // Password validation
        if (userData.password) {
            const passwordValidation = this.authSystem.validatePassword(userData.password);
            if (!passwordValidation.isValid) {
                this.showFieldError('password', 'Password must be at least 6 characters');
                isValid = false;
            }
        }

        // Confirm password validation
        if (userData.password !== userData.confirmPassword) {
            this.showFieldError('confirmPassword', 'Passwords do not match');
            isValid = false;
        }

        // Terms agreement
        if (!userData.agreeTerms) {
            this.showError('You must agree to the Terms of Service and Privacy Policy');
            isValid = false;
        }

        return isValid;
    }

    getFieldLabel(fieldName) {
        const labels = {
            firstName: 'First Name',
            lastName: 'Last Name',
            email: 'Email',
            phone: 'Phone',
            address: 'Address',
            city: 'City',
            pincode: 'Pincode',
            password: 'Password',
            confirmPassword: 'Confirm Password'
        };
        return labels[fieldName] || fieldName;
    }

    updatePasswordStrength() {
        const password = document.getElementById('password').value;
        const strengthIndicator = document.getElementById('passwordStrength');

        if (password) {
            const strength = this.authSystem.getPasswordStrength(password);
            strengthIndicator.className = `password-strength ${strength}`;
        } else {
            strengthIndicator.className = 'password-strength';
        }
    }

    togglePasswordVisibility(fieldId) {
        const passwordInput = document.getElementById(fieldId);
        const toggleIcon = document.querySelector(`#toggle${fieldId.charAt(0).toUpperCase() + fieldId.slice(1)} i`);

        if (passwordInput.type === 'password') {
            passwordInput.type = 'text';
            toggleIcon.className = 'fas fa-eye-slash';
        } else {
            passwordInput.type = 'password';
            toggleIcon.className = 'fas fa-eye';
        }
    }

    checkRedirect() {
        this.authSystem.onAuthStateChanged((user) => {
            if (user) {
                const userType = this.authSystem.getUserType();
                if (userType === 'admin') {
                    window.location.href = 'admin-dashboard.html';
                } else {
                    window.location.href = 'user-dashboard.html';
                }
            }
        });
    }

    showSuccessModal(userData) {
        const modal = document.getElementById('successModal');
        const userNameElement = document.querySelector('.success-message-text');

        if (modal) {
            // Personalize the success message
            if (userNameElement && userData.fullName) {
                userNameElement.innerHTML = `
                    Welcome to GasBook, <strong>${userData.fullName}</strong>!
                    Your account has been created successfully.
                `;
            }

            // Show modal with animation
            modal.classList.remove('hidden');
            document.body.style.overflow = 'hidden'; // Prevent background scrolling

            // Add celebration effect
            this.addCelebrationEffect();

            this.logger.info('Success modal displayed for user registration');
        }
    }

    hideSuccessModal() {
        const modal = document.getElementById('successModal');

        if (modal) {
            modal.classList.add('hidden');
            document.body.style.overflow = ''; // Restore scrolling
            this.logger.info('Success modal hidden');
        }
    }

    addCelebrationEffect() {
        // Add confetti or celebration animation
        const celebrationContainer = document.createElement('div');
        celebrationContainer.className = 'celebration-container';
        celebrationContainer.innerHTML = `
            <div class="confetti">🎉</div>
            <div class="confetti">🎊</div>
            <div class="confetti">✨</div>
            <div class="confetti">🎈</div>
            <div class="confetti">🎉</div>
        `;

        document.body.appendChild(celebrationContainer);

        // Remove celebration after animation
        setTimeout(() => {
            if (celebrationContainer.parentNode) {
                celebrationContainer.parentNode.removeChild(celebrationContainer);
            }
        }, 3000);
    }

    showFieldError(fieldId, message) {
        const field = document.getElementById(fieldId);
        field.classList.add('error');

        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${message}`;
        field.parentNode.appendChild(errorDiv);
    }

    showError(message) {
        this.showAlert(message, 'error');
    }

    showSuccess(message) {
        this.showAlert(message, 'success');
    }

    showAlert(message, type) {
        const alertDiv = document.createElement('div');
        alertDiv.className = `alert alert-${type}`;
        alertDiv.textContent = message;

        const container = document.querySelector('.auth-card');
        container.insertBefore(alertDiv, container.firstChild);

        setTimeout(() => {
            alertDiv.remove();
        }, 5000);
    }

    showLoading(show) {
        const spinner = document.getElementById('loading-spinner');
        const registerBtn = document.getElementById('registerBtn');

        if (show) {
            spinner.classList.remove('hidden');
            registerBtn.disabled = true;
            registerBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating Account...';
        } else {
            spinner.classList.add('hidden');
            registerBtn.disabled = false;
            registerBtn.innerHTML = '<i class="fas fa-user-plus"></i> Create Account';
        }
    }
}

// Admin Login Page Class
class AdminLoginPage {
    constructor() {
        this.authSystem = new AuthSystem();
        this.logger = new Logger('AdminLoginPage');
        this.init();
    }

    init() {
        this.bindEvents();
        this.checkRedirect();
    }

    bindEvents() {
        const adminLoginForm = document.getElementById('adminLoginForm');
        const togglePassword = document.getElementById('toggleAdminPassword');

        if (adminLoginForm) {
            adminLoginForm.addEventListener('submit', (e) => this.handleAdminLogin(e));
        }

        if (togglePassword) {
            togglePassword.addEventListener('click', () => this.togglePasswordVisibility());
        }
    }

    async handleAdminLogin(e) {
        e.preventDefault();

        const email = document.getElementById('adminEmail').value.trim();
        const password = document.getElementById('adminPassword').value;
        const adminCode = document.getElementById('adminCode').value.trim();

        if (!this.validateForm(email, password, adminCode)) {
            return;
        }

        try {
            this.showLoading(true);
            await this.authSystem.adminSignIn(email, password, adminCode);

            // Show admin success modal
            this.showAdminSuccessModal();

            // Redirect after showing modal
            setTimeout(() => {
                window.location.href = 'admin-dashboard.html';
            }, 2000);

        } catch (error) {
            this.showError(error.message);
        } finally {
            this.showLoading(false);
        }
    }

    validateForm(email, password, adminCode) {
        let isValid = true;

        if (!email) {
            this.showFieldError('adminEmail', 'Email is required');
            isValid = false;
        } else if (!this.authSystem.validateEmail(email)) {
            this.showFieldError('adminEmail', 'Invalid email format');
            isValid = false;
        }

        if (!password) {
            this.showFieldError('adminPassword', 'Password is required');
            isValid = false;
        }

        if (!adminCode) {
            this.showFieldError('adminCode', 'Admin access code is required');
            isValid = false;
        }

        return isValid;
    }

    togglePasswordVisibility() {
        const passwordInput = document.getElementById('adminPassword');
        const toggleIcon = document.querySelector('#toggleAdminPassword i');

        if (passwordInput.type === 'password') {
            passwordInput.type = 'text';
            toggleIcon.className = 'fas fa-eye-slash';
        } else {
            passwordInput.type = 'password';
            toggleIcon.className = 'fas fa-eye';
        }
    }

    checkRedirect() {
        this.authSystem.onAuthStateChanged((user) => {
            if (user && this.authSystem.getUserType() === 'admin') {
                window.location.href = 'admin-dashboard.html';
            }
        });
    }

    showAdminSuccessModal() {
        const modal = document.getElementById('adminSuccessModal');

        if (modal) {
            modal.classList.remove('hidden');
            document.body.style.overflow = 'hidden';

            // Add celebration effect with admin theme
            this.addAdminCelebrationEffect();

            this.logger.info('Admin success modal displayed');
        }
    }

    addAdminCelebrationEffect() {
        // Add admin-themed celebration animation
        const celebrationContainer = document.createElement('div');
        celebrationContainer.className = 'celebration-container';
        celebrationContainer.innerHTML = `
            <div class="confetti">🛡️</div>
            <div class="confetti">⚡</div>
            <div class="confetti">🔐</div>
        `;

        document.body.appendChild(celebrationContainer);

        // Remove celebration after animation
        setTimeout(() => {
            if (celebrationContainer.parentNode) {
                celebrationContainer.parentNode.removeChild(celebrationContainer);
            }
        }, 2000);
    }

    showFieldError(fieldId, message) {
        const field = document.getElementById(fieldId);
        const existingError = field.parentNode.querySelector('.error-message');

        if (existingError) {
            existingError.remove();
        }

        field.classList.add('error');
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${message}`;
        field.parentNode.appendChild(errorDiv);
    }

    showError(message) {
        this.showAlert(message, 'error');
    }

    showSuccess(message) {
        this.showAlert(message, 'success');
    }

    showAlert(message, type) {
        const alertDiv = document.createElement('div');
        alertDiv.className = `alert alert-${type}`;
        alertDiv.textContent = message;

        const container = document.querySelector('.auth-card');
        container.insertBefore(alertDiv, container.firstChild);

        setTimeout(() => {
            alertDiv.remove();
        }, 5000);
    }

    showLoading(show) {
        const spinner = document.getElementById('loading-spinner');
        const loginBtn = document.getElementById('adminLoginBtn');

        if (show) {
            spinner.classList.remove('hidden');
            loginBtn.disabled = true;
            loginBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Authenticating...';
        } else {
            spinner.classList.add('hidden');
            loginBtn.disabled = false;
            loginBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Admin Login';
        }
    }
}

// Global auth system instance
window.authSystem = new AuthSystem();
