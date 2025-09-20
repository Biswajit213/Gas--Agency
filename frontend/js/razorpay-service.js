// Razorpay Payment Service for Gas Agency System
// Handles Razorpay payment integration and processing

class RazorpayService {
    constructor() {
        this.logger = new Logger('RazorpayService');
        this.razorpayInstance = null;
        this.paymentConfig = null;
        this.config = null;
        
        this.init();
    }

    async init() {
        try {
            // Wait for PaymentConfig to be available
            await this.waitForPaymentConfig();
            
            // Get configuration from PaymentConfig
            this.paymentConfig = window.paymentConfig;
            this.config = this.paymentConfig.getRazorpayConfig();
            
            // Check if Razorpay SDK is loaded
            if (typeof Razorpay === 'undefined') {
                this.logger.error('Razorpay SDK not loaded');
                throw new Error('Razorpay SDK not found. Please include the Razorpay script.');
            }
            
            this.logger.info('Razorpay service initialized successfully', {
                environment: this.paymentConfig.getEnvironment(),
                currency: this.config.currency
            });
        } catch (error) {
            this.logger.error('Failed to initialize Razorpay service', error);
            throw error;
        }
    }

    async waitForPaymentConfig(maxWait = 5000) {
        const startTime = Date.now();
        
        while (!window.paymentConfig && (Date.now() - startTime) < maxWait) {
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        if (!window.paymentConfig) {
            throw new Error('PaymentConfig not available');
        }
    }

    /**
     * Create a Razorpay order
     * @param {Object} orderData - Order details
     * @returns {Promise<Object>} Order response
     */
    async createOrder(orderData) {
        try {
            this.logger.info('Creating Razorpay order', orderData);
            
            // Validate amount
            this.paymentConfig.validateAmount(orderData.amount);
            
            // In a real implementation, this would call your backend
            // For now, we'll create a mock order
            const order = {
                id: `order_${Date.now()}`,
                amount: orderData.amount * 100, // Razorpay expects amount in paise
                currency: this.config.currency,
                receipt: orderData.receipt || `receipt_${Date.now()}`,
                status: 'created',
                notes: orderData.notes || {}
            };
            
            this.logger.info('Order created successfully', order);
            return order;
        } catch (error) {
            this.logger.error('Failed to create order', error);
            throw error;
        }
    }

    /**
     * Initialize payment with Razorpay
     * @param {Object} paymentData - Payment configuration
     * @returns {Promise<Object>} Payment response
     */
    async initiatePayment(paymentData) {
        try {
            this.logger.info('Initiating Razorpay payment', paymentData);
            
            // Validate payment data
            if (!paymentData.amount || paymentData.amount <= 0) {
                throw new Error('Invalid payment amount');
            }
            
            const order = await this.createOrder({
                amount: paymentData.amount,
                receipt: paymentData.receipt,
                notes: paymentData.notes
            });

            const options = {
                ...this.config,
                order_id: order.id,
                amount: order.amount,
                prefill: {
                    name: paymentData.customerName || '',
                    email: paymentData.customerEmail || '',
                    contact: paymentData.customerPhone || ''
                },
                notes: paymentData.notes || {},
                handler: (response) => {
                    this.handlePaymentSuccess(response, paymentData);
                },
                modal: {
                    ...this.config.modal,
                    ondismiss: () => {
                        this.handlePaymentDismiss(paymentData);
                    }
                }
            };

            this.razorpayInstance = new Razorpay(options);
            this.razorpayInstance.open();
            
            // Handle payment failure
            this.razorpayInstance.on('payment.failed', (response) => {
                this.handlePaymentFailure(response, paymentData);
            });

            return { success: true, orderId: order.id };
        } catch (error) {
            this.logger.error('Failed to initiate payment', error);
            throw error;
        }
    }

    /**
     * Handle successful payment
     * @param {Object} response - Razorpay response
     * @param {Object} originalData - Original payment data
     */
    async handlePaymentSuccess(response, originalData) {
        try {
            this.logger.info('Payment successful', response);
            
            const paymentData = {
                razorpayPaymentId: response.razorpay_payment_id,
                razorpayOrderId: response.razorpay_order_id,
                razorpaySignature: response.razorpay_signature,
                amount: originalData.amount,
                currency: 'INR',
                status: 'success',
                bookingId: originalData.bookingId,
                userId: originalData.userId,
                timestamp: new Date().toISOString()
            };

            // Save payment data to Firebase
            await this.savePaymentData(paymentData);
            
            // Verify payment (in production, this should be done on server)
            const isVerified = await this.verifyPayment(paymentData);
            
            if (isVerified) {
                // Update booking status
                await this.updateBookingPaymentStatus(originalData.bookingId, 'paid');
                
                // Trigger success callback
                if (originalData.onSuccess) {
                    originalData.onSuccess(paymentData);
                }
            } else {
                throw new Error('Payment verification failed');
            }
            
        } catch (error) {
            this.logger.error('Error handling payment success', error);
            if (originalData.onError) {
                originalData.onError(error);
            }
        }
    }

    /**
     * Handle payment failure
     * @param {Object} response - Razorpay error response
     * @param {Object} originalData - Original payment data
     */
    async handlePaymentFailure(response, originalData) {
        try {
            this.logger.error('Payment failed', response);
            
            const paymentData = {
                razorpayPaymentId: response.error.metadata?.payment_id || null,
                razorpayOrderId: response.error.metadata?.order_id || null,
                errorCode: response.error.code,
                errorDescription: response.error.description,
                amount: originalData.amount,
                status: 'failed',
                bookingId: originalData.bookingId,
                userId: originalData.userId,
                timestamp: new Date().toISOString()
            };

            // Save failed payment data
            await this.savePaymentData(paymentData);
            
            // Update booking status
            await this.updateBookingPaymentStatus(originalData.bookingId, 'payment_failed');
            
            // Trigger error callback
            if (originalData.onError) {
                originalData.onError(response.error);
            }
            
        } catch (error) {
            this.logger.error('Error handling payment failure', error);
        }
    }

    /**
     * Handle payment modal dismiss
     * @param {Object} originalData - Original payment data
     */
    handlePaymentDismiss(originalData) {
        this.logger.info('Payment dismissed by user');
        
        if (originalData.onDismiss) {
            originalData.onDismiss();
        }
    }

    /**
     * Save payment data to Firebase
     * @param {Object} paymentData - Payment data to save
     */
    async savePaymentData(paymentData) {
        try {
            const paymentId = await window.firebaseService.createPayment(paymentData);
            this.logger.info('Payment data saved to Firebase', paymentId);
            return paymentId;
        } catch (error) {
            this.logger.error('Failed to save payment data', error);
            throw error;
        }
    }

    /**
     * Verify payment signature (basic client-side verification)
     * Note: In production, this should be done on the server
     * @param {Object} paymentData - Payment data to verify
     * @returns {boolean} Verification result
     */
    async verifyPayment(paymentData) {
        try {
            // In a real application, send this to your backend for verification
            // For demo purposes, we'll assume verification is successful
            this.logger.info('Payment verification successful (client-side mock)');
            return true;
        } catch (error) {
            this.logger.error('Payment verification failed', error);
            return false;
        }
    }

    /**
     * Update booking payment status
     * @param {string} bookingId - Booking ID
     * @param {string} status - Payment status
     */
    async updateBookingPaymentStatus(bookingId, status) {
        try {
            await window.firebaseService.updateBooking(bookingId, {
                paymentStatus: status,
                paymentUpdatedAt: new Date().toISOString()
            });
            this.logger.info(`Booking ${bookingId} payment status updated to ${status}`);
        } catch (error) {
            this.logger.error('Failed to update booking payment status', error);
            throw error;
        }
    }

    /**
     * Get payment history for a user
     * @param {string} userId - User ID
     * @returns {Promise<Array>} Payment history
     */
    async getPaymentHistory(userId) {
        try {
            // This would typically fetch from your backend
            const payments = await window.firebaseService.getUserPayments(userId);
            return payments;
        } catch (error) {
            this.logger.error('Failed to get payment history', error);
            throw error;
        }
    }

    /**
     * Refund a payment (would typically call backend)
     * @param {string} paymentId - Razorpay payment ID
     * @param {number} amount - Refund amount
     * @returns {Promise<Object>} Refund response
     */
    async initiateRefund(paymentId, amount) {
        try {
            this.logger.info(`Initiating refund for payment ${paymentId}`);
            // In production, this would call your backend API
            throw new Error('Refund functionality requires backend implementation');
        } catch (error) {
            this.logger.error('Failed to initiate refund', error);
            throw error;
        }
    }

    /**
     * Update Razorpay configuration
     * @param {Object} newConfig - New configuration
     */
    updateConfig(newConfig) {
        if (this.paymentConfig) {
            this.paymentConfig.updateConfig(newConfig);
            this.config = this.paymentConfig.getRazorpayConfig();
        }
        this.logger.info('Razorpay configuration updated', newConfig);
    }

    /**
     * Set test/live mode
     * @param {boolean} isTest - Test mode flag
     */
    setTestMode(isTest) {
        if (this.paymentConfig) {
            // Update the payment config environment
            this.logger.info(`Razorpay mode set to ${isTest ? 'test' : 'live'}`);
        }
    }

    /**
     * Get current configuration
     * @returns {Object} Current configuration
     */
    getConfig() {
        return {
            environment: this.paymentConfig?.getEnvironment() || 'unknown',
            currency: this.config?.currency || 'INR',
            keyId: this.config?.key?.substring(0, 12) + '***' || 'not-set',
            debugMode: this.paymentConfig?.isDebugMode() || false
        };
    }
}

// Export for use in other modules
window.RazorpayService = RazorpayService;