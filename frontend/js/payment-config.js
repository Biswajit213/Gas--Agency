// Payment Configuration for Gas Agency System
// Centralized configuration for Razorpay and other payment methods

class PaymentConfig {
    constructor() {
        this.environment = this.detectEnvironment();
        this.config = this.getConfiguration();
        this.logger = new Logger('PaymentConfig');
    }

    detectEnvironment() {
        // Detect environment based on hostname
        const hostname = window.location.hostname;
        
        if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname.includes('local')) {
            return 'development';
        } else if (hostname.includes('staging') || hostname.includes('test')) {
            return 'staging';
        } else {
            return 'production';
        }
    }

    getConfiguration() {
        const baseConfig = {
            currency: 'INR',
            locale: 'en-IN',
            timeout: 30000, // 30 seconds
            retryAttempts: 3,
            
            // Company details
            company: {
                name: 'GasBook - Gas Agency',
                description: 'Gas Cylinder Booking Payment',
                logo: '/favicon.ico',
                support: {
                    email: 'support@gasbook.com',
                    phone: '+91-XXXXXXXXXX',
                    url: 'https://gasbook.com/support'
                }
            },

            // UI Configuration
            theme: {
                color: '#FF6B35',
                backdrop_color: 'rgba(0, 0, 0, 0.6)'
            },

            // Payment method preferences
            paymentMethods: {
                card: true,
                netbanking: true,
                upi: true,
                wallet: true,
                emi: false, // Enable for higher value transactions
                paylater: false
            },

            // Transaction limits
            limits: {
                min: 1, // ₹1
                max: 50000, // ₹50,000 for gas cylinder bookings
                dailyLimit: 200000, // ₹2,00,000 per day per user
                monthlyLimit: 500000 // ₹5,00,000 per month per user
            },

            // Fee structure (for display purposes)
            fees: {
                domesticCard: 2.0, // 2%
                internationalCard: 3.0, // 3%
                netBanking: 2.0, // 2%
                upi: 0.0, // Free for UPI
                wallet: 2.0 // 2%
            }
        };

        // Environment-specific configurations
        const envConfigs = {
            development: {
                ...baseConfig,
                razorpay: {
                    keyId: 'rzp_test_your_test_key_here', // Replace with your test key
                    isLive: false,
                    notes: {
                        environment: 'development',
                        source: 'gas-agency-web'
                    }
                },
                webhook: {
                    url: 'http://localhost:3000/api/razorpay/webhook',
                    secret: 'test_webhook_secret'
                },
                debug: true,
                mockPayments: true // Allow mock successful payments
            },

            staging: {
                ...baseConfig,
                razorpay: {
                    keyId: 'rzp_test_your_staging_key_here', // Replace with staging key
                    isLive: false,
                    notes: {
                        environment: 'staging',
                        source: 'gas-agency-web'
                    }
                },
                webhook: {
                    url: 'https://staging.gasbook.com/api/razorpay/webhook',
                    secret: 'staging_webhook_secret'
                },
                debug: true,
                mockPayments: false
            },

            production: {
                ...baseConfig,
                razorpay: {
                    keyId: 'rzp_live_your_live_key_here', // Replace with live key
                    isLive: true,
                    notes: {
                        environment: 'production',
                        source: 'gas-agency-web'
                    }
                },
                webhook: {
                    url: 'https://gasbook.com/api/razorpay/webhook',
                    secret: 'production_webhook_secret'
                },
                debug: false,
                mockPayments: false,
                
                // Production-specific limits
                limits: {
                    ...baseConfig.limits,
                    max: 100000, // ₹1,00,000 for production
                    dailyLimit: 500000, // ₹5,00,000 per day
                    monthlyLimit: 1000000 // ₹10,00,000 per month
                }
            }
        };

        return envConfigs[this.environment] || envConfigs.development;
    }

    // Get Razorpay configuration
    getRazorpayConfig() {
        return {
            key: this.config.razorpay.keyId,
            currency: this.config.currency,
            name: this.config.company.name,
            description: this.config.company.description,
            image: this.config.company.logo,
            theme: this.config.theme,
            modal: {
                ondismiss: () => {
                    this.logger.info('Payment modal dismissed');
                },
                confirm_close: true,
                escape: true,
                animation: true,
                backdrop_close: false
            },
            retry: {
                enabled: true,
                max_count: this.config.retryAttempts
            },
            timeout: this.config.timeout,
            remember_customer: false,
            readonly: {
                email: false,
                contact: false
            },
            hidden: {
                email: false,
                contact: false
            }
        };
    }

    // Validate payment amount
    validateAmount(amount) {
        if (!amount || amount < this.config.limits.min) {
            throw new Error(`Minimum payment amount is ₹${this.config.limits.min}`);
        }

        if (amount > this.config.limits.max) {
            throw new Error(`Maximum payment amount is ₹${this.config.limits.max}`);
        }

        return true;
    }

    // Get payment methods available
    getAvailablePaymentMethods() {
        return Object.entries(this.config.paymentMethods)
            .filter(([method, enabled]) => enabled)
            .map(([method, enabled]) => method);
    }

    // Calculate convenience fees (if applicable)
    calculateConvenienceFee(amount, method = 'card') {
        if (method === 'upi') {
            return 0; // UPI is free
        }

        const feePercentage = this.config.fees[method] || this.config.fees.domesticCard;
        return Math.round((amount * feePercentage) / 100);
    }

    // Get payment method display names
    getPaymentMethodName(method) {
        const names = {
            card: 'Credit/Debit Card',
            netbanking: 'Net Banking',
            upi: 'UPI',
            wallet: 'Wallet',
            emi: 'EMI',
            paylater: 'Pay Later'
        };
        return names[method] || method.toUpperCase();
    }

    // Check if environment supports mock payments
    supportsMockPayments() {
        return this.config.mockPayments || false;
    }

    // Get webhook configuration
    getWebhookConfig() {
        return this.config.webhook;
    }

    // Get debug mode status
    isDebugMode() {
        return this.config.debug || false;
    }

    // Get environment name
    getEnvironment() {
        return this.environment;
    }

    // Update configuration dynamically
    updateConfig(updates) {
        this.config = { ...this.config, ...updates };
        this.logger.info('Payment configuration updated', updates);
    }

    // Validate Razorpay key format
    validateRazorpayKey(key) {
        const testKeyPattern = /^rzp_test_[a-zA-Z0-9]+$/;
        const liveKeyPattern = /^rzp_live_[a-zA-Z0-9]+$/;
        
        if (this.environment === 'production') {
            return liveKeyPattern.test(key);
        } else {
            return testKeyPattern.test(key);
        }
    }

    // Get formatted currency amount
    formatAmount(amount) {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: this.config.currency,
            minimumFractionDigits: 0,
            maximumFractionDigits: 2
        }).format(amount);
    }

    // Get transaction receipt configuration
    getReceiptConfig(orderId) {
        return {
            receipt: `gas_${orderId}_${Date.now()}`,
            notes: {
                ...this.config.razorpay.notes,
                orderId: orderId,
                timestamp: new Date().toISOString()
            }
        };
    }

    // Log configuration on initialization
    logConfiguration() {
        this.logger.info('Payment configuration initialized', {
            environment: this.environment,
            razorpayKey: this.config.razorpay.keyId.substring(0, 12) + '***',
            currency: this.config.currency,
            maxAmount: this.config.limits.max,
            debugMode: this.config.debug
        });
    }
}

// Initialize global payment configuration
window.PaymentConfig = PaymentConfig;

// Auto-initialize when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    if (!window.paymentConfig) {
        window.paymentConfig = new PaymentConfig();
        window.paymentConfig.logConfiguration();
    }
});

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = PaymentConfig;
}