// Booking system for Gas Agency System
// Handles gas cylinder booking functionality

class BookingSystem {
    constructor() {
        this.logger = new Logger('BookingSystem');
        this.currentUser = null;
        this.razorpayService = null;
        this.cylinderPrices = {
            'domestic-14kg': 850,
            'domestic-5kg': 450,
            'commercial-19kg': 1200,
            'commercial-35kg': 2100
        };
        this.deliveryCharge = 50;
        this.currentBookingData = null;
        this.init();
    }

    init() {
        this.logger.info('Initializing Booking System');
        this.bindEvents();
        this.setMinDate();
        this.loadUserData();
        this.initializeRazorpay();
    }

    async initializeRazorpay() {
        try {
            // Wait for RazorpayService to be available
            if (typeof RazorpayService !== 'undefined') {
                this.razorpayService = new RazorpayService();
                this.logger.info('Razorpay service initialized');
            } else {
                this.logger.warn('RazorpayService not available');
            }
        } catch (error) {
            this.logger.error('Failed to initialize Razorpay service', error);
        }
    }

    bindEvents() {
        const bookingForm = document.getElementById('bookingForm');
        const cylinderType = document.getElementById('cylinderType');
        const quantity = document.getElementById('quantity');
        const paymentMethod = document.getElementById('paymentMethod');
        const payNowButton = document.getElementById('payNowButton');

        if (bookingForm) {
            bookingForm.addEventListener('submit', (e) => this.handleBookingSubmit(e));
        }

        if (cylinderType) {
            cylinderType.addEventListener('change', () => this.updateSummary());
        }

        if (quantity) {
            quantity.addEventListener('input', () => this.updateSummary());
        }

        if (paymentMethod) {
            paymentMethod.addEventListener('change', () => this.handlePaymentMethodChange());
        }

        if (payNowButton) {
            payNowButton.addEventListener('click', () => this.handlePayNowClick());
        }

        // Real-time validation
        const requiredFields = document.querySelectorAll('[required]');
        requiredFields.forEach(field => {
            field.addEventListener('blur', () => this.validateField(field));
            field.addEventListener('input', () => this.clearFieldError(field));
        });
    }

    setMinDate() {
        const deliveryDate = document.getElementById('deliveryDate');
        if (deliveryDate) {
            // Set minimum date to tomorrow
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            deliveryDate.min = tomorrow.toISOString().split('T')[0];
            
            // Set maximum date to 30 days from now
            const maxDate = new Date();
            maxDate.setDate(maxDate.getDate() + 30);
            deliveryDate.max = maxDate.toISOString().split('T')[0];
        }
    }

    async loadUserData() {
        try {
            const user = window.authSystem.getCurrentUser();
            if (user) {
                this.currentUser = user;
                
                // Try to get user data from Firestore
                const userData = await window.firebaseService.getUserData(user.uid);
                if (userData) {
                    this.prefillUserData(userData);
                }
            }
        } catch (error) {
            this.logger.error('Failed to load user data', error);
        }
    }

    prefillUserData(userData) {
        // Prefill contact phone if available
        const contactPhone = document.getElementById('contactPhone');
        if (contactPhone && userData.phone) {
            contactPhone.value = userData.phone;
        }

        // Prefill address if available
        const deliveryAddress = document.getElementById('deliveryAddress');
        if (deliveryAddress && userData.address) {
            deliveryAddress.value = userData.address;
        }

        // Prefill pincode if available
        const pincode = document.getElementById('pincode');
        if (pincode && userData.pincode) {
            pincode.value = userData.pincode;
        }
    }

    handlePaymentMethodChange() {
        const paymentMethod = document.getElementById('paymentMethod').value;
        const paymentMethodInfo = document.getElementById('paymentMethodInfo');
        const paymentMethodDescription = document.getElementById('paymentMethodDescription');
        const submitButton = document.getElementById('submitBooking');
        const submitButtonText = document.getElementById('submitButtonText');
        const payNowButton = document.getElementById('payNowButton');
        const paymentAmount = document.getElementById('paymentAmount');

        // Update payment method info
        if (paymentMethodInfo && paymentMethodDescription) {
            switch (paymentMethod) {
                case 'cod':
                    paymentMethodDescription.textContent = 'Pay cash when your gas cylinder is delivered to your doorstep';
                    paymentMethodInfo.classList.remove('hidden');
                    break;
                case 'razorpay':
                    paymentMethodDescription.textContent = 'Secure online payment with Credit/Debit Card, UPI, Net Banking, and Wallets';
                    paymentMethodInfo.classList.remove('hidden');
                    break;
                case 'upi':
                    paymentMethodDescription.textContent = 'Pay using your UPI app like GPay, PhonePe, Paytm, or BHIM';
                    paymentMethodInfo.classList.remove('hidden');
                    break;
                default:
                    paymentMethodInfo.classList.add('hidden');
            }
        }

        // Update submit button based on payment method
        if (submitButton && submitButtonText) {
            if (paymentMethod === 'razorpay') {
                submitButtonText.textContent = 'Proceed to Payment';
                submitButton.className = 'btn btn-success';
            } else {
                submitButtonText.textContent = 'Place Booking';
                submitButton.className = 'btn btn-primary';
            }
        }

        // Update pay now button amount
        if (paymentAmount) {
            const total = this.calculateTotal();
            paymentAmount.textContent = total;
        }
    }

    calculateTotal() {
        const cylinderType = document.getElementById('cylinderType').value;
        const quantity = parseInt(document.getElementById('quantity').value) || 1;
        
        if (cylinderType && this.cylinderPrices[cylinderType]) {
            const unitPrice = this.cylinderPrices[cylinderType];
            const subtotal = unitPrice * quantity;
            return subtotal + this.deliveryCharge;
        }
        return this.deliveryCharge;
    }
    updateSummary() {
        const cylinderType = document.getElementById('cylinderType').value;
        const quantity = parseInt(document.getElementById('quantity').value) || 1;

        const summaryType = document.getElementById('summaryType');
        const summaryQuantity = document.getElementById('summaryQuantity');
        const summaryUnitPrice = document.getElementById('summaryUnitPrice');
        const summaryDelivery = document.getElementById('summaryDelivery');
        const summaryTotal = document.getElementById('summaryTotal');
        const paymentAmount = document.getElementById('paymentAmount');

        if (cylinderType && this.cylinderPrices[cylinderType]) {
            const unitPrice = this.cylinderPrices[cylinderType];
            const subtotal = unitPrice * quantity;
            const total = subtotal + this.deliveryCharge;

            // Update summary display
            summaryType.textContent = this.getCylinderDisplayName(cylinderType);
            summaryQuantity.textContent = quantity;
            summaryUnitPrice.textContent = `₹${unitPrice}`;
            summaryDelivery.textContent = `₹${this.deliveryCharge}`;
            summaryTotal.innerHTML = `<strong>₹${total}</strong>`;

            // Update payment amount
            if (paymentAmount) {
                paymentAmount.textContent = total;
            }
        } else {
            // Reset summary
            summaryType.textContent = '-';
            summaryQuantity.textContent = quantity;
            summaryUnitPrice.textContent = '₹0';
            summaryDelivery.textContent = `₹${this.deliveryCharge}`;
            summaryTotal.innerHTML = '<strong>₹0</strong>';
            
            if (paymentAmount) {
                paymentAmount.textContent = this.deliveryCharge;
            }
        }
    }

    getCylinderDisplayName(type) {
        const names = {
            'domestic-14kg': 'Domestic 14.2 KG',
            'domestic-5kg': 'Domestic 5 KG',
            'commercial-19kg': 'Commercial 19 KG',
            'commercial-35kg': 'Commercial 35 KG'
        };
        return names[type] || type;
    }

    async handleBookingSubmit(e) {
        e.preventDefault();
        
        if (!this.validateForm()) {
            return;
        }

        try {
            this.showLoading(true);
            
            const bookingData = this.collectBookingData();
            const paymentMethod = bookingData.paymentMethod;
            
            // Store booking data for later use
            this.currentBookingData = bookingData;
            
            if (paymentMethod === 'razorpay') {
                // For Razorpay, first create the booking, then initiate payment
                const bookingId = await this.submitBooking({...bookingData, paymentStatus: 'pending'});
                this.currentBookingData.bookingId = bookingId;
                
                // Initiate Razorpay payment
                await this.initiateRazorpayPayment(bookingData, bookingId);
            } else {
                // For COD and other methods, proceed normally
                const bookingId = await this.submitBooking({...bookingData, paymentStatus: 'pending'});
                this.showSuccessModal(bookingId, bookingData);
                this.logger.info('Booking submitted successfully', { bookingId });
            }
            
        } catch (error) {
            this.logger.error('Booking submission failed', error);
            this.showError('Failed to submit booking. Please try again.');
        } finally {
            this.showLoading(false);
        }
    }

    async initiateRazorpayPayment(bookingData, bookingId) {
        if (!this.razorpayService) {
            throw new Error('Razorpay service not initialized');
        }

        const paymentData = {
            amount: bookingData.totalAmount,
            customerName: this.currentUser.displayName || '',
            customerEmail: this.currentUser.email || '',
            customerPhone: bookingData.contactPhone || '',
            bookingId: bookingId,
            userId: this.currentUser.uid,
            receipt: `booking_${bookingId}`,
            notes: {
                bookingId: bookingId,
                cylinderType: bookingData.cylinderType,
                quantity: bookingData.quantity
            },
            onSuccess: (paymentResponse) => {
                this.handlePaymentSuccess(paymentResponse, bookingData, bookingId);
            },
            onError: (error) => {
                this.handlePaymentError(error, bookingData, bookingId);
            },
            onDismiss: () => {
                this.handlePaymentDismiss(bookingData, bookingId);
            }
        };

        await this.razorpayService.initiatePayment(paymentData);
    }

    async handlePayNowClick() {
        if (!this.currentBookingData) {
            this.showError('Please fill the booking form first');
            return;
        }

        try {
            await this.initiateRazorpayPayment(this.currentBookingData, this.currentBookingData.bookingId);
        } catch (error) {
            this.logger.error('Payment initiation failed', error);
            this.showError('Failed to initiate payment. Please try again.');
        }
    }

    handlePaymentSuccess(paymentResponse, bookingData, bookingId) {
        this.logger.info('Payment completed successfully', paymentResponse);
        this.showSuccessModal(bookingId, {...bookingData, paymentStatus: 'paid'});
        this.showSuccess('Payment completed successfully!');
    }

    handlePaymentError(error, bookingData, bookingId) {
        this.logger.error('Payment failed', error);
        this.showError(`Payment failed: ${error.description || error.message || 'Unknown error'}`);
        
        // Show option to retry payment or change payment method
        this.showPaymentRetryModal(bookingId, bookingData);
    }

    handlePaymentDismiss(bookingData, bookingId) {
        this.logger.info('Payment dismissed by user');
        this.showError('Payment was cancelled. You can retry payment from your dashboard.');
    }

    showPaymentRetryModal(bookingId, bookingData) {
        // Create a simple retry modal
        const retryHtml = `
            <div class="payment-retry-modal" style="
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: white;
                padding: 30px;
                border-radius: 10px;
                box-shadow: 0 4px 20px rgba(0,0,0,0.3);
                z-index: 10001;
                max-width: 400px;
                text-align: center;
            ">
                <h3>Payment Failed</h3>
                <p>Your booking has been created but payment failed. You can:</p>
                <div style="margin: 20px 0;">
                    <button class="btn btn-primary" onclick="window.location.reload()">Try Payment Again</button>
                    <button class="btn btn-secondary" onclick="window.location.href='user-dashboard.html'" style="margin-left: 10px;">Go to Dashboard</button>
                </div>
            </div>
            <div class="modal-overlay" style="
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0,0,0,0.5);
                z-index: 10000;
            "></div>
        `;
        
        const modalContainer = document.createElement('div');
        modalContainer.innerHTML = retryHtml;
        document.body.appendChild(modalContainer);
    }

    collectBookingData() {
        const form = document.getElementById('bookingForm');
        const formData = new FormData(form);
        
        const cylinderType = formData.get('cylinderType');
        const quantity = parseInt(formData.get('quantity'));
        const unitPrice = this.cylinderPrices[cylinderType];
        const subtotal = unitPrice * quantity;
        const total = subtotal + this.deliveryCharge;

        return {
            userId: this.currentUser.uid,
            userEmail: this.currentUser.email,
            cylinderType: cylinderType,
            cylinderDisplayName: this.getCylinderDisplayName(cylinderType),
            quantity: quantity,
            unitPrice: unitPrice,
            subtotal: subtotal,
            deliveryCharge: this.deliveryCharge,
            totalAmount: total,
            deliveryAddress: formData.get('deliveryAddress'),
            pincode: formData.get('pincode'),
            contactPhone: formData.get('contactPhone'),
            deliveryDate: formData.get('deliveryDate'),
            deliveryTime: formData.get('deliveryTime'),
            paymentMethod: formData.get('paymentMethod'),
            specialInstructions: formData.get('specialInstructions') || '',
            status: 'pending',
            paymentStatus: 'pending',
            orderDate: new Date().toISOString()
        };
    }

    async submitBooking(bookingData) {
        try {
            // Create booking in Firestore
            const bookingId = await window.firebaseService.createBooking(bookingData);
            
            // Update user's cylinder usage count
            await this.updateUserCylinderCount(bookingData.userId, bookingData.quantity);
            
            return bookingId;
        } catch (error) {
            this.logger.error('Failed to submit booking to Firebase', error);
            throw error;
        }
    }

    async updateUserCylinderCount(userId, quantity) {
        try {
            const userData = await window.firebaseService.getUserData(userId);
            if (userData) {
                const newUsedCount = (userData.cylindersUsed || 0) + quantity;
                await window.firebaseService.updateUserData(userId, {
                    cylindersUsed: newUsedCount
                });
            }
        } catch (error) {
            this.logger.warn('Failed to update user cylinder count', error);
            // Don't throw error as booking was successful
        }
    }

    validateForm() {
        const requiredFields = document.querySelectorAll('[required]');
        let isValid = true;

        requiredFields.forEach(field => {
            if (!this.validateField(field)) {
                isValid = false;
            }
        });

        // Additional custom validations
        if (!this.validatePincode()) isValid = false;
        if (!this.validatePhone()) isValid = false;
        if (!this.validateDeliveryDate()) isValid = false;

        return isValid;
    }

    validateField(field) {
        const value = field.value.trim();
        const fieldName = field.name;

        this.clearFieldError(field);

        if (field.hasAttribute('required') && !value) {
            this.showFieldError(field, 'This field is required');
            return false;
        }

        // Field-specific validation
        switch (fieldName) {
            case 'quantity':
                const qty = parseInt(value);
                if (qty < 1 || qty > 5) {
                    this.showFieldError(field, 'Quantity must be between 1 and 5');
                    return false;
                }
                break;

            case 'pincode':
                if (value && !/^[0-9]{6}$/.test(value)) {
                    this.showFieldError(field, 'Pincode must be 6 digits');
                    return false;
                }
                break;

            case 'contactPhone':
                if (value && !/^[+]?[\d\s\-\(\)]{10,}$/.test(value)) {
                    this.showFieldError(field, 'Please enter a valid phone number');
                    return false;
                }
                break;
        }

        return true;
    }

    validatePincode() {
        const pincode = document.getElementById('pincode').value.trim();
        if (pincode && !/^[0-9]{6}$/.test(pincode)) {
            this.showFieldError(document.getElementById('pincode'), 'Pincode must be 6 digits');
            return false;
        }
        return true;
    }

    validatePhone() {
        const phone = document.getElementById('contactPhone').value.trim();
        if (phone && !/^[+]?[\d\s\-\(\)]{10,}$/.test(phone)) {
            this.showFieldError(document.getElementById('contactPhone'), 'Please enter a valid phone number');
            return false;
        }
        return true;
    }

    validateDeliveryDate() {
        const deliveryDate = document.getElementById('deliveryDate').value;
        if (deliveryDate) {
            const selectedDate = new Date(deliveryDate);
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            tomorrow.setHours(0, 0, 0, 0);

            if (selectedDate < tomorrow) {
                this.showFieldError(document.getElementById('deliveryDate'), 'Delivery date must be at least tomorrow');
                return false;
            }
        }
        return true;
    }

    showFieldError(field, message) {
        field.classList.add('error');
        
        // Remove existing error
        const existingError = field.parentNode.querySelector('.error-message');
        if (existingError) {
            existingError.remove();
        }
        
        // Add new error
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

    showSuccessModal(bookingId, bookingData) {
        const modal = document.getElementById('bookingSuccessModal');
        const bookingIdElement = document.getElementById('bookingId');
        const expectedDeliveryElement = document.getElementById('expectedDelivery');

        if (modal && bookingIdElement && expectedDeliveryElement) {
            bookingIdElement.textContent = bookingId.substring(0, 8).toUpperCase();
            
            const deliveryDate = new Date(bookingData.deliveryDate);
            expectedDeliveryElement.textContent = deliveryDate.toLocaleDateString('en-IN', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });

            modal.classList.remove('hidden');
            document.body.style.overflow = 'hidden';
        }
    }

    showLoading(show) {
        const spinner = document.getElementById('loading-spinner');
        const submitBtn = document.getElementById('submitBooking');
        
        if (spinner) {
            if (show) {
                spinner.classList.remove('hidden');
            } else {
                spinner.classList.add('hidden');
            }
        }
        
        if (submitBtn) {
            submitBtn.disabled = show;
            if (show) {
                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
            } else {
                submitBtn.innerHTML = '<i class="fas fa-check"></i> Place Booking';
            }
        }
    }

    showError(message) {
        // Create error notification
        const errorDiv = document.createElement('div');
        errorDiv.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: #e74c3c;
            color: white;
            padding: 15px 25px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            z-index: 10000;
            font-family: Arial, sans-serif;
            max-width: 90%;
            text-align: center;
        `;
        errorDiv.innerHTML = `
            <strong><i class="fas fa-exclamation-triangle"></i> Error</strong><br>
            ${message}
        `;
        document.body.appendChild(errorDiv);

        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (errorDiv.parentNode) {
                errorDiv.parentNode.removeChild(errorDiv);
            }
        }, 5000);
    }

    showSuccess(message) {
        // Create success notification
        const successDiv = document.createElement('div');
        successDiv.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: #27ae60;
            color: white;
            padding: 15px 25px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            z-index: 10000;
            font-family: Arial, sans-serif;
            max-width: 90%;
            text-align: center;
        `;
        successDiv.innerHTML = `
            <strong><i class="fas fa-check-circle"></i> Success</strong><br>
            ${message}
        `;
        document.body.appendChild(successDiv);

        // Auto-remove after 3 seconds
        setTimeout(() => {
            if (successDiv.parentNode) {
                successDiv.parentNode.removeChild(successDiv);
            }
        }, 3000);
    }
}

// Initialize booking system when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Wait for Firebase to be ready
    setTimeout(() => {
        if (typeof BookingSystem !== 'undefined' && window.firebaseService && window.authSystem) {
            window.bookingSystem = new BookingSystem();
        }
    }, 1000);
});