// Logger utility for Gas Agency System
// Provides comprehensive logging functionality with different levels and storage

class Logger {
    constructor(context = 'App') {
        this.context = context;
        this.levels = {
            ERROR: 0,
            WARN: 1,
            INFO: 2,
            DEBUG: 3
        };
        this.currentLevel = this.levels.INFO;
        this.maxLogs = 1000; // Maximum number of logs to store
        this.init();
    }

    init() {
        // Initialize logger
        this.setupStorage();
        this.cleanupOldLogs();
        this.info(`Logger initialized for context: ${this.context}`);
    }

    setupStorage() {
        // Setup localStorage for log persistence
        if (!localStorage.getItem('gasAgencyLogs')) {
            localStorage.setItem('gasAgencyLogs', JSON.stringify([]));
        }
    }

    setLevel(level) {
        if (typeof level === 'string') {
            level = this.levels[level.toUpperCase()];
        }
        this.currentLevel = level;
        this.info(`Log level set to: ${Object.keys(this.levels)[level]}`);
    }

    error(message, error = null) {
        this.log('ERROR', message, error);
    }

    warn(message, data = null) {
        this.log('WARN', message, data);
    }

    info(message, data = null) {
        this.log('INFO', message, data);
    }

    debug(message, data = null) {
        this.log('DEBUG', message, data);
    }

    log(level, message, data = null) {
        const levelNum = this.levels[level];
        
        // Check if we should log this level
        if (levelNum > this.currentLevel) {
            return;
        }

        const timestamp = new Date().toISOString();
        const logEntry = {
            timestamp,
            level,
            context: this.context,
            message,
            data: data ? this.serializeData(data) : null,
            url: window.location.href,
            userAgent: navigator.userAgent
        };

        // Console output with styling
        this.outputToConsole(logEntry);

        // Store in localStorage
        this.storeLog(logEntry);

        // Send to server if configured
        this.sendToServer(logEntry);
    }

    outputToConsole(logEntry) {
        const { timestamp, level, context, message, data } = logEntry;
        const timeStr = new Date(timestamp).toLocaleTimeString();
        const prefix = `[${timeStr}] [${level}] [${context}]`;

        // Style based on log level
        const styles = {
            ERROR: 'color: #e74c3c; font-weight: bold;',
            WARN: 'color: #f39c12; font-weight: bold;',
            INFO: 'color: #3498db;',
            DEBUG: 'color: #95a5a6;'
        };

        console.log(`%c${prefix} ${message}`, styles[level]);
        
        if (data) {
            console.log('Data:', data);
        }

        // For errors, also show stack trace
        if (level === 'ERROR' && data instanceof Error) {
            console.error(data);
        }
    }

    storeLog(logEntry) {
        try {
            const logs = JSON.parse(localStorage.getItem('gasAgencyLogs') || '[]');
            logs.push(logEntry);

            // Keep only the most recent logs
            if (logs.length > this.maxLogs) {
                logs.splice(0, logs.length - this.maxLogs);
            }

            localStorage.setItem('gasAgencyLogs', JSON.stringify(logs));
        } catch (error) {
            console.error('Failed to store log:', error);
        }
    }

    sendToServer(logEntry) {
        // Only send ERROR and WARN logs to server
        if (!['ERROR', 'WARN'].includes(logEntry.level)) {
            return;
        }

        // Skip if no server endpoint configured
        const serverEndpoint = this.getServerEndpoint();
        if (!serverEndpoint) {
            return;
        }

        // Send asynchronously without blocking
        setTimeout(() => {
            fetch(serverEndpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(logEntry)
            }).catch(error => {
                console.error('Failed to send log to server:', error);
            });
        }, 0);
    }

    getServerEndpoint() {
        // Return server logging endpoint if configured
        return window.GAS_AGENCY_CONFIG?.logging?.endpoint || null;
    }

    serializeData(data) {
        try {
            if (data instanceof Error) {
                return {
                    name: data.name,
                    message: data.message,
                    stack: data.stack
                };
            }
            
            if (typeof data === 'object') {
                return JSON.parse(JSON.stringify(data));
            }
            
            return data;
        } catch (error) {
            return '[Unserializable data]';
        }
    }

    cleanupOldLogs() {
        try {
            const logs = JSON.parse(localStorage.getItem('gasAgencyLogs') || '[]');
            const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
            
            const recentLogs = logs.filter(log => 
                new Date(log.timestamp) > oneDayAgo
            );

            if (recentLogs.length !== logs.length) {
                localStorage.setItem('gasAgencyLogs', JSON.stringify(recentLogs));
                this.info(`Cleaned up ${logs.length - recentLogs.length} old logs`);
            }
        } catch (error) {
            console.error('Failed to cleanup old logs:', error);
        }
    }

    // Utility methods for retrieving logs
    getLogs(level = null, limit = 100) {
        try {
            const logs = JSON.parse(localStorage.getItem('gasAgencyLogs') || '[]');
            
            let filteredLogs = logs;
            if (level) {
                filteredLogs = logs.filter(log => log.level === level.toUpperCase());
            }

            return filteredLogs.slice(-limit).reverse(); // Most recent first
        } catch (error) {
            console.error('Failed to retrieve logs:', error);
            return [];
        }
    }

    getErrorLogs(limit = 50) {
        return this.getLogs('ERROR', limit);
    }

    exportLogs() {
        const logs = this.getLogs();
        const dataStr = JSON.stringify(logs, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `gas-agency-logs-${new Date().toISOString().split('T')[0]}.json`;
        link.click();
        
        URL.revokeObjectURL(url);
        this.info('Logs exported successfully');
    }

    clearLogs() {
        localStorage.setItem('gasAgencyLogs', JSON.stringify([]));
        this.info('All logs cleared');
    }

    // Performance logging
    startTimer(label) {
        const startTime = performance.now();
        return {
            end: () => {
                const endTime = performance.now();
                const duration = endTime - startTime;
                this.info(`Timer [${label}]: ${duration.toFixed(2)}ms`);
                return duration;
            }
        };
    }

    // User action logging
    logUserAction(action, details = {}) {
        this.info(`User Action: ${action}`, {
            action,
            details,
            timestamp: new Date().toISOString(),
            page: window.location.pathname
        });
    }

    // API request logging
    logApiRequest(method, url, status, duration) {
        const level = status >= 400 ? 'ERROR' : 'INFO';
        this.log(level, `API ${method} ${url}`, {
            method,
            url,
            status,
            duration: `${duration}ms`
        });
    }

    // Firebase operation logging
    logFirebaseOperation(operation, collection, success, error = null) {
        if (success) {
            this.info(`Firebase ${operation} on ${collection} successful`);
        } else {
            this.error(`Firebase ${operation} on ${collection} failed`, error);
        }
    }

    // Authentication logging
    logAuth(action, success, userType = null, error = null) {
        if (success) {
            this.info(`Auth ${action} successful`, { userType });
        } else {
            this.error(`Auth ${action} failed`, error);
        }
    }

    // Payment logging
    logPayment(action, amount, method, success, error = null) {
        const data = { action, amount, method };
        
        if (success) {
            this.info(`Payment ${action} successful`, data);
        } else {
            this.error(`Payment ${action} failed`, { ...data, error });
        }
    }
}

// Global logger instance
window.Logger = Logger;

// Create default logger
if (typeof window !== 'undefined') {
    window.logger = new Logger('Global');
}

// Export for Node.js environments
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Logger;
}
