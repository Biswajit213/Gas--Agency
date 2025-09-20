// Main JavaScript file for Gas Agency System
// Author: Gas Agency System
// Version: 1.0.0

class GasAgencyApp {
    constructor() {
        this.init();
        this.bindEvents();
        this.logger = new Logger('GasAgencyApp');
        this.logger.info('Application initialized');
    }

    init() {
        // Initialize application
        this.setupNavigation();
        this.setupSmoothScrolling();
        this.setupLoadingSpinner();
        this.checkAuthState();
    }

    bindEvents() {
        // Bind all event listeners
        document.addEventListener('DOMContentLoaded', () => {
            this.logger.info('DOM Content Loaded');
        });

        window.addEventListener('load', () => {
            this.hideLoadingSpinner();
            this.logger.info('Window loaded');
        });

        window.addEventListener('resize', () => {
            this.handleResize();
        });

        // Navigation events
        const hamburger = document.querySelector('.hamburger');
        const navMenu = document.querySelector('.nav-menu');

        if (hamburger && navMenu) {
            hamburger.addEventListener('click', () => {
                this.toggleMobileMenu();
            });
        }

        // Close mobile menu when clicking on a link
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => {
                this.closeMobileMenu();
            });
        });

        // Form validation events
        document.querySelectorAll('.form-input').forEach(input => {
            input.addEventListener('blur', (e) => {
                this.validateField(e.target);
            });

            input.addEventListener('input', (e) => {
                this.clearFieldError(e.target);
            });
        });
    }

    setupNavigation() {
        // Setup navigation functionality
        const navbar = document.querySelector('.navbar');
        let lastScrollTop = 0;

        window.addEventListener('scroll', () => {
            const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
            
            // Add/remove scrolled class
            if (scrollTop > 50) {
                navbar.classList.add('scrolled');
            } else {
                navbar.classList.remove('scrolled');
            }

            // Hide/show navbar on scroll
            if (scrollTop > lastScrollTop && scrollTop > 100) {
                navbar.style.transform = 'translateY(-100%)';
            } else {
                navbar.style.transform = 'translateY(0)';
            }
            
            lastScrollTop = scrollTop;
        });
    }

    setupSmoothScrolling() {
        // Setup smooth scrolling for anchor links
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', (e) => {
                e.preventDefault();
                const target = document.querySelector(anchor.getAttribute('href'));
                
                if (target) {
                    const offsetTop = target.offsetTop - 70; // Account for fixed navbar
                    
                    window.scrollTo({
                        top: offsetTop,
                        behavior: 'smooth'
                    });
                    
                    this.logger.info(`Smooth scroll to ${anchor.getAttribute('href')}`);
                }
            });
        });
    }

    setupLoadingSpinner() {
        // Setup loading spinner functionality
        this.loadingSpinner = document.getElementById('loading-spinner');
    }

    showLoadingSpinner() {
        if (this.loadingSpinner) {
            this.loadingSpinner.classList.remove('hidden');
            this.logger.info('Loading spinner shown');
        }
    }

    hideLoadingSpinner() {
        if (this.loadingSpinner) {
            this.loadingSpinner.classList.add('hidden');
            this.logger.info('Loading spinner hidden');
        }
    }

    toggleMobileMenu() {
        const hamburger = document.querySelector('.hamburger');
        const navMenu = document.querySelector('.nav-menu');

        if (hamburger && navMenu) {
            hamburger.classList.toggle('active');
            navMenu.classList.toggle('active');
            
            // Prevent body scroll when menu is open
            if (navMenu.classList.contains('active')) {
                document.body.style.overflow = 'hidden';
            } else {
                document.body.style.overflow = '';
            }
            
            this.logger.info('Mobile menu toggled');
        }
    }

    closeMobileMenu() {
        const hamburger = document.querySelector('.hamburger');
        const navMenu = document.querySelector('.nav-menu');

        if (hamburger && navMenu) {
            hamburger.classList.remove('active');
            navMenu.classList.remove('active');
            document.body.style.overflow = '';
            this.logger.info('Mobile menu closed');
        }
    }

    handleResize() {
        // Handle window resize events
        const width = window.innerWidth;
        
        if (width > 768) {
            this.closeMobileMenu();
        }
        
        this.logger.info(`Window resized to ${width}px`);
    }

    checkAuthState() {
        // Check if user is authenticated
        const token = localStorage.getItem('authToken');
        const userType = localStorage.getItem('userType');
        
        if (token && userType) {
            this.updateNavForAuthenticatedUser(userType);
            this.logger.info(`User authenticated as ${userType}`);
        }
    }

    updateNavForAuthenticatedUser(userType) {
        // Update navigation for authenticated users
        const loginBtn = document.querySelector('.login-btn');
        
        if (loginBtn) {
            if (userType === 'admin') {
                loginBtn.textContent = 'Admin Dashboard';
                loginBtn.href = 'admin-dashboard.html';
            } else {
                loginBtn.textContent = 'Dashboard';
                loginBtn.href = 'user-dashboard.html';
            }
        }
    }

    // Form validation methods
    validateField(field) {
        const value = field.value.trim();
        const fieldName = field.name || field.id;
        let isValid = true;
        let errorMessage = '';

        // Clear previous errors
        this.clearFieldError(field);

        // Required field validation
        if (field.hasAttribute('required') && !value) {
            isValid = false;
            errorMessage = `${this.getFieldLabel(field)} is required`;
        }

        // Email validation
        if (field.type === 'email' && value) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(value)) {
                isValid = false;
                errorMessage = 'Please enter a valid email address';
            }
        }

        // Phone validation
        if (field.type === 'tel' && value) {
            const phoneRegex = /^[+]?[\d\s\-\(\)]{10,}$/;
            if (!phoneRegex.test(value)) {
                isValid = false;
                errorMessage = 'Please enter a valid phone number';
            }
        }

        // Password validation
        if (field.type === 'password' && value) {
            if (value.length < 6) {
                isValid = false;
                errorMessage = 'Password must be at least 6 characters long';
            }
        }

        // Show error if validation failed
        if (!isValid) {
            this.showFieldError(field, errorMessage);
        }

        return isValid;
    }

    clearFieldError(field) {
        const errorElement = field.parentNode.querySelector('.error-message');
        if (errorElement) {
            errorElement.remove();
        }
        field.classList.remove('error');
    }

    showFieldError(field, message) {
        field.classList.add('error');
        
        const errorElement = document.createElement('div');
        errorElement.className = 'error-message';
        errorElement.textContent = message;
        
        field.parentNode.appendChild(errorElement);
    }

    getFieldLabel(field) {
        const label = field.parentNode.querySelector('label');
        return label ? label.textContent.replace('*', '').trim() : field.name || field.id;
    }

    // Utility methods
    showAlert(message, type = 'info') {
        const alertDiv = document.createElement('div');
        alertDiv.className = `alert alert-${type}`;
        alertDiv.textContent = message;

        // Insert at the top of the page
        const container = document.querySelector('.container') || document.body;
        container.insertBefore(alertDiv, container.firstChild);

        // Auto remove after 5 seconds
        setTimeout(() => {
            alertDiv.remove();
        }, 5000);

        this.logger.info(`Alert shown: ${type} - ${message}`);
    }

    formatDate(date) {
        return new Date(date).toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }

    formatCurrency(amount) {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR'
        }).format(amount);
    }

    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    // API helper methods
    async makeRequest(url, options = {}) {
        this.showLoadingSpinner();
        
        try {
            const response = await fetch(url, {
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers
                },
                ...options
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            this.logger.info(`API request successful: ${url}`);
            return data;
        } catch (error) {
            this.logger.error(`API request failed: ${url}`, error);
            throw error;
        } finally {
            this.hideLoadingSpinner();
        }
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.gasAgencyApp = new GasAgencyApp();
});

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = GasAgencyApp;
}
