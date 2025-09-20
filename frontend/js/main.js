// Main JavaScript file for Gas Agency System
// Handles global functionality, navigation, and page interactions

// Hero Slider Class
class HeroSlider {
    constructor() {
        this.slides = document.querySelectorAll('.hero-slide');
        this.dots = document.querySelectorAll('.dot');
        this.currentSlide = 0;
        this.slideCount = this.slides.length;
        this.autoPlayInterval = null;
        this.autoPlayDelay = 5000; // 5 seconds
        
        // Debug logging
        console.log('HeroSlider initialized:', {
            slidesCount: this.slides.length,
            dotsCount: this.dots.length,
            slides: this.slides,
            dots: this.dots
        });
        
        if (this.slides.length > 0) {
            this.init();
        }
    }
    
    init() {
        this.setupAutoPlay();
        this.setupKeyboardNavigation();
        this.setupTouchNavigation();
        
        // Pause auto-play on hover
        const heroSection = document.querySelector('.hero');
        if (heroSection) {
            heroSection.addEventListener('mouseenter', () => this.pauseAutoPlay());
            heroSection.addEventListener('mouseleave', () => this.resumeAutoPlay());
        }
    }
    
    nextSlide() {
        this.currentSlide = (this.currentSlide + 1) % this.slideCount;
        this.showSlide(this.currentSlide);
        this.resetAutoPlay();
    }
    
    prevSlide() {
        this.currentSlide = (this.currentSlide - 1 + this.slideCount) % this.slideCount;
        this.showSlide(this.currentSlide);
        this.resetAutoPlay();
    }
    
    currentSlide(slideIndex) {
        this.currentSlide = slideIndex - 1;
        this.showSlide(this.currentSlide);
        this.resetAutoPlay();
    }
    
    showSlide(index) {
        // Hide all slides
        this.slides.forEach(slide => {
            slide.classList.remove('active');
        });
        
        // Remove active class from all dots
        this.dots.forEach(dot => {
            dot.classList.remove('active');
        });
        
        // Show current slide
        if (this.slides[index]) {
            this.slides[index].classList.add('active');
        }
        
        // Activate current dot
        if (this.dots[index]) {
            this.dots[index].classList.add('active');
        }
    }
    
    setupAutoPlay() {
        this.autoPlayInterval = setInterval(() => {
            this.nextSlide();
        }, this.autoPlayDelay);
    }
    
    pauseAutoPlay() {
        if (this.autoPlayInterval) {
            clearInterval(this.autoPlayInterval);
            this.autoPlayInterval = null;
        }
    }
    
    resumeAutoPlay() {
        if (!this.autoPlayInterval) {
            this.setupAutoPlay();
        }
    }
    
    resetAutoPlay() {
        this.pauseAutoPlay();
        this.resumeAutoPlay();
    }
    
    setupKeyboardNavigation() {
        document.addEventListener('keydown', (event) => {
            if (event.key === 'ArrowLeft') {
                this.prevSlide();
            } else if (event.key === 'ArrowRight') {
                this.nextSlide();
            }
        });
    }
    
    setupTouchNavigation() {
        let startX = 0;
        let endX = 0;
        
        const heroSection = document.querySelector('.hero');
        if (heroSection) {
            heroSection.addEventListener('touchstart', (event) => {
                startX = event.touches[0].clientX;
            });
            
            heroSection.addEventListener('touchend', (event) => {
                endX = event.changedTouches[0].clientX;
                this.handleSwipe(startX, endX);
            });
        }
    }
    
    handleSwipe(startX, endX) {
        const threshold = 50; // Minimum swipe distance
        const diff = startX - endX;
        
        if (Math.abs(diff) > threshold) {
            if (diff > 0) {
                // Swipe left - next slide
                this.nextSlide();
            } else {
                // Swipe right - previous slide
                this.prevSlide();
            }
        }
    }
}

class GasAgencyApp {
    constructor() {
        this.logger = new Logger('GasAgencyApp');
        this.init();
    }

    init() {
        this.logger.info('Initializing Gas Agency Application');
        this.setupEventListeners();
        this.setupNavigation();
        this.setupSmoothScrolling();
        this.setupLoadingStates();
        this.initializeHeroSlider();
        this.checkAuthState();
        this.logger.info('Gas Agency Application initialized successfully');
    }

    setupEventListeners() {
        // DOM Content Loaded
        document.addEventListener('DOMContentLoaded', () => {
            this.onDOMReady();
        });

        // Window Load
        window.addEventListener('load', () => {
            this.onWindowLoad();
        });

        // Before Unload
        window.addEventListener('beforeunload', () => {
            this.onBeforeUnload();
        });

        // Error Handling
        window.addEventListener('error', (event) => {
            this.handleGlobalError(event);
        });

        // Unhandled Promise Rejections
        window.addEventListener('unhandledrejection', (event) => {
            this.handleUnhandledRejection(event);
        });
    }

    onDOMReady() {
        this.logger.info('DOM Content Loaded');
        this.hideLoadingSpinner();
        this.setupFormValidation();
        this.setupTooltips();
    }

    onWindowLoad() {
        this.logger.info('Window fully loaded');
        this.optimizeImages();
        this.setupLazyLoading();
    }

    onBeforeUnload() {
        this.logger.info('Page unloading');
        // Save any pending data
        this.savePendingData();
    }

    handleGlobalError(event) {
        this.logger.error('Global JavaScript Error', {
            message: event.message,
            filename: event.filename,
            lineno: event.lineno,
            colno: event.colno,
            error: event.error
        });
    }

    handleUnhandledRejection(event) {
        this.logger.error('Unhandled Promise Rejection', {
            reason: event.reason,
            promise: event.promise
        });
    }

    setupNavigation() {
        const hamburger = document.querySelector('.hamburger');
        const navMenu = document.querySelector('.nav-menu');

        if (hamburger && navMenu) {
            hamburger.addEventListener('click', () => {
                this.toggleMobileMenu(hamburger, navMenu);
            });

            // Close menu when clicking on links
            const navLinks = document.querySelectorAll('.nav-link');
            navLinks.forEach(link => {
                link.addEventListener('click', () => {
                    this.closeMobileMenu(hamburger, navMenu);
                });
            });

            // Close menu when clicking outside
            document.addEventListener('click', (event) => {
                if (!hamburger.contains(event.target) && !navMenu.contains(event.target)) {
                    this.closeMobileMenu(hamburger, navMenu);
                }
            });
        }
    }

    toggleMobileMenu(hamburger, navMenu) {
        hamburger.classList.toggle('active');
        navMenu.classList.toggle('active');
        
        const isOpen = navMenu.classList.contains('active');
        this.logger.logUserAction('mobile_menu_toggle', { isOpen });
        
        // Prevent body scroll when menu is open
        document.body.style.overflow = isOpen ? 'hidden' : '';
    }

    closeMobileMenu(hamburger, navMenu) {
        hamburger.classList.remove('active');
        navMenu.classList.remove('active');
        document.body.style.overflow = '';
    }

    setupSmoothScrolling() {
        // Smooth scrolling for anchor links
        const anchorLinks = document.querySelectorAll('a[href^="#"]');
        
        anchorLinks.forEach(link => {
            link.addEventListener('click', (event) => {
                event.preventDefault();
                
                const targetId = link.getAttribute('href').substring(1);
                const targetElement = document.getElementById(targetId);
                
                if (targetElement) {
                    this.smoothScrollTo(targetElement);
                    this.logger.logUserAction('smooth_scroll', { targetId });
                }
            });
        });
    }

    smoothScrollTo(element) {
        const navbarHeight = document.querySelector('.navbar')?.offsetHeight || 0;
        const targetPosition = element.offsetTop - navbarHeight - 20;
        
        window.scrollTo({
            top: targetPosition,
            behavior: 'smooth'
        });
    }

    setupLoadingStates() {
        // Show loading spinner for form submissions
        const forms = document.querySelectorAll('form');
        
        forms.forEach(form => {
            form.addEventListener('submit', () => {
                this.showLoadingSpinner();
            });
        });

        // Show loading for navigation
        const navLinks = document.querySelectorAll('a[href$=".html"]');
        
        navLinks.forEach(link => {
            link.addEventListener('click', () => {
                this.showLoadingSpinner();
            });
        });
    }

    showLoadingSpinner() {
        const spinner = document.getElementById('loading-spinner');
        if (spinner) {
            spinner.classList.remove('hidden');
        }
    }

    hideLoadingSpinner() {
        const spinner = document.getElementById('loading-spinner');
        if (spinner) {
            spinner.classList.add('hidden');
        }
    }

    setupFormValidation() {
        const forms = document.querySelectorAll('form');
        
        forms.forEach(form => {
            const inputs = form.querySelectorAll('input, textarea, select');
            
            inputs.forEach(input => {
                input.addEventListener('blur', () => {
                    this.validateField(input);
                });
                
                input.addEventListener('input', () => {
                    this.clearFieldError(input);
                });
            });
        });
    }

    validateField(field) {
        const value = field.value.trim();
        const type = field.type;
        const required = field.hasAttribute('required');
        
        // Clear previous errors
        this.clearFieldError(field);
        
        // Required field validation
        if (required && !value) {
            this.showFieldError(field, 'This field is required');
            return false;
        }
        
        // Type-specific validation
        if (value) {
            switch (type) {
                case 'email':
                    if (!this.isValidEmail(value)) {
                        this.showFieldError(field, 'Please enter a valid email address');
                        return false;
                    }
                    break;
                    
                case 'tel':
                    if (!this.isValidPhone(value)) {
                        this.showFieldError(field, 'Please enter a valid phone number');
                        return false;
                    }
                    break;
                    
                case 'password':
                    if (value.length < 6) {
                        this.showFieldError(field, 'Password must be at least 6 characters');
                        return false;
                    }
                    break;
            }
        }
        
        // Custom validation patterns
        const pattern = field.getAttribute('pattern');
        if (pattern && value && !new RegExp(pattern).test(value)) {
            this.showFieldError(field, 'Please enter a valid format');
            return false;
        }
        
        return true;
    }

    showFieldError(field, message) {
        field.classList.add('error');
        
        // Remove existing error message
        const existingError = field.parentNode.querySelector('.error-message');
        if (existingError) {
            existingError.remove();
        }
        
        // Add new error message
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${message}`;
        field.parentNode.appendChild(errorDiv);
    }

    clearFieldError(field) {
        field.classList.remove('error');
        const errorMessage = field.parentNode.querySelector('.error-message');
        if (errorMessage) {
            errorMessage.remove();
        }
    }

    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    isValidPhone(phone) {
        const phoneRegex = /^[+]?[\d\s\-\(\)]{10,}$/;
        return phoneRegex.test(phone);
    }

    setupTooltips() {
        const tooltipElements = document.querySelectorAll('[data-tooltip]');
        
        tooltipElements.forEach(element => {
            element.addEventListener('mouseenter', (event) => {
                this.showTooltip(event.target);
            });
            
            element.addEventListener('mouseleave', () => {
                this.hideTooltip();
            });
        });
    }

    showTooltip(element) {
        const tooltipText = element.getAttribute('data-tooltip');
        if (!tooltipText) return;
        
        const tooltip = document.createElement('div');
        tooltip.className = 'tooltip';
        tooltip.textContent = tooltipText;
        tooltip.id = 'active-tooltip';
        
        document.body.appendChild(tooltip);
        
        // Position tooltip
        const rect = element.getBoundingClientRect();
        tooltip.style.left = rect.left + (rect.width / 2) - (tooltip.offsetWidth / 2) + 'px';
        tooltip.style.top = rect.top - tooltip.offsetHeight - 10 + 'px';
    }

    hideTooltip() {
        const tooltip = document.getElementById('active-tooltip');
        if (tooltip) {
            tooltip.remove();
        }
    }

    optimizeImages() {
        const images = document.querySelectorAll('img');
        
        images.forEach(img => {
            if (!img.complete) {
                img.addEventListener('load', () => {
                    img.classList.add('loaded');
                });
                
                img.addEventListener('error', () => {
                    this.logger.warn('Image failed to load', { src: img.src });
                    img.classList.add('error');
                });
            } else {
                img.classList.add('loaded');
            }
        });
    }

    setupLazyLoading() {
        const lazyImages = document.querySelectorAll('img[data-src]');
        
        if ('IntersectionObserver' in window) {
            const imageObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        const img = entry.target;
                        img.src = img.dataset.src;
                        img.classList.remove('lazy');
                        imageObserver.unobserve(img);
                    }
                });
            });
            
            lazyImages.forEach(img => imageObserver.observe(img));
        } else {
            // Fallback for older browsers
            lazyImages.forEach(img => {
                img.src = img.dataset.src;
                img.classList.remove('lazy');
            });
        }
    }

    checkAuthState() {
        // Check if user is authenticated and redirect if needed
        const currentPage = window.location.pathname.split('/').pop();
        const protectedPages = ['user-dashboard.html', 'admin-dashboard.html'];
        const authPages = ['login.html', 'register.html', 'admin-login.html'];
        
        if (typeof firebaseService !== 'undefined' && firebaseService.auth) {
            firebaseService.auth.onAuthStateChanged((user) => {
                if (user) {
                    // User is signed in
                    if (authPages.includes(currentPage)) {
                        // Redirect authenticated users away from auth pages
                        const userType = localStorage.getItem('userType');
                        if (userType === 'admin') {
                            window.location.href = 'admin-dashboard.html';
                        } else {
                            window.location.href = 'user-dashboard.html';
                        }
                    }
                } else {
                    // User is not signed in
                    if (protectedPages.includes(currentPage)) {
                        // Redirect unauthenticated users to login
                        window.location.href = 'login.html';
                    }
                }
            });
        }
    }

    initializeHeroSlider() {
        // Initialize hero slider if it exists on the page
        const heroSlider = document.querySelector('.hero-slider');
        if (heroSlider) {
            this.heroSlider = new HeroSlider();
            // Make slider globally accessible for onclick handlers
            window.heroSlider = this.heroSlider;
            this.logger.info('Hero slider initialized');
        }
    }

    savePendingData() {
        // Save any form data that might be lost
        const forms = document.querySelectorAll('form');
        
        forms.forEach(form => {
            const formData = new FormData(form);
            const data = Object.fromEntries(formData.entries());
            
            if (Object.keys(data).length > 0) {
                const formId = form.id || 'unnamed-form';
                localStorage.setItem(`pending-form-${formId}`, JSON.stringify(data));
            }
        });
    }

    // Utility methods
    showAlert(message, type = 'info') {
        const alertDiv = document.createElement('div');
        alertDiv.className = `alert alert-${type}`;
        alertDiv.textContent = message;
        
        document.body.appendChild(alertDiv);
        
        setTimeout(() => {
            alertDiv.remove();
        }, 5000);
    }

    formatCurrency(amount) {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR'
        }).format(amount);
    }

    formatDate(date) {
        return new Intl.DateTimeFormat('en-IN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        }).format(new Date(date));
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    window.gasAgencyApp = new GasAgencyApp();
});

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = GasAgencyApp;
}
