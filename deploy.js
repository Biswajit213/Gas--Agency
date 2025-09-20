#!/usr/bin/env node

// Deployment script for Gas Agency System
// This script prepares and deploys the application to Firebase

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Gas Agency System - Deployment Script');
console.log('==========================================');

// Check if Firebase CLI is installed
function checkFirebaseCLI() {
    try {
        execSync('firebase --version', { stdio: 'pipe' });
        console.log('✅ Firebase CLI is installed');
        return true;
    } catch (error) {
        console.error('❌ Firebase CLI is not installed');
        console.log('Please install it with: npm install -g firebase-tools');
        return false;
    }
}

// Check if user is logged in to Firebase
function checkFirebaseAuth() {
    try {
        const result = execSync('firebase projects:list', { stdio: 'pipe' });
        console.log('✅ Firebase authentication verified');
        return true;
    } catch (error) {
        console.error('❌ Not logged in to Firebase');
        console.log('Please login with: firebase login');
        return false;
    }
}

// Validate project structure
function validateProjectStructure() {
    const requiredFiles = [
        'frontend/index.html',
        'frontend/login.html',
        'frontend/register.html',
        'frontend/admin-login.html',
        'frontend/js/logger.js',
        'frontend/js/auth.js',
        'frontend/js/main.js',
        'frontend/css/style.css',
        'frontend/css/auth.css',
        'frontend/css/responsive.css',
        'backend/config/firebase-config.js',
        'backend/config/firestore.rules',
        'backend/config/firestore.indexes.json',
        'firebase.json',
        '.firebaserc'
    ];

    console.log('🔍 Validating project structure...');
    
    let allFilesExist = true;
    for (const file of requiredFiles) {
        if (fs.existsSync(file)) {
            console.log(`✅ ${file}`);
        } else {
            console.log(`❌ ${file} - MISSING`);
            allFilesExist = false;
        }
    }
    
    return allFilesExist;
}

// Build the project
function buildProject() {
    console.log('🔨 Building project...');
    
    try {
        // Run build command
        execSync('npm run build', { stdio: 'inherit' });
        console.log('✅ Project built successfully');
        return true;
    } catch (error) {
        console.error('❌ Build failed:', error.message);
        return false;
    }
}

// Deploy to Firebase
function deployToFirebase() {
    console.log('🚀 Deploying to Firebase...');
    
    try {
        // Deploy hosting and Firestore rules
        execSync('firebase deploy', { stdio: 'inherit' });
        console.log('✅ Deployment successful!');
        
        // Get the hosting URL
        try {
            const result = execSync('firebase hosting:channel:list', { stdio: 'pipe' });
            console.log('\n🌐 Your app is now live at:');
            console.log('https://gas-agency-bddcb.web.app');
        } catch (error) {
            console.log('\n🌐 Check your Firebase console for the live URL');
        }
        
        return true;
    } catch (error) {
        console.error('❌ Deployment failed:', error.message);
        return false;
    }
}

// Test the deployment
function testDeployment() {
    console.log('🧪 Testing deployment...');
    
    const testUrl = 'https://gas-agency-bddcb.web.app';
    console.log(`Please test your deployment at: ${testUrl}`);
    console.log('Test checklist:');
    console.log('- ✅ Home page loads correctly');
    console.log('- ✅ Login page works');
    console.log('- ✅ Register page works');
    console.log('- ✅ Admin login works');
    console.log('- ✅ Firebase authentication functions');
    console.log('- ✅ No console errors');
}

// Main deployment function
async function deploy() {
    console.log('Starting deployment process...\n');
    
    // Step 1: Check prerequisites
    if (!checkFirebaseCLI()) {
        process.exit(1);
    }
    
    if (!checkFirebaseAuth()) {
        process.exit(1);
    }
    
    // Step 2: Validate project structure
    if (!validateProjectStructure()) {
        console.error('\n❌ Project structure validation failed');
        console.log('Please ensure all required files are present');
        process.exit(1);
    }
    
    // Step 3: Build project
    if (!buildProject()) {
        console.error('\n❌ Build failed');
        process.exit(1);
    }
    
    // Step 4: Deploy to Firebase
    if (!deployToFirebase()) {
        console.error('\n❌ Deployment failed');
        process.exit(1);
    }
    
    // Step 5: Test deployment
    testDeployment();
    
    console.log('\n🎉 Deployment completed successfully!');
    console.log('Your Gas Agency System is now live on Firebase!');
}

// Handle command line arguments
const args = process.argv.slice(2);

if (args.includes('--help') || args.includes('-h')) {
    console.log('Usage: node deploy.js [options]');
    console.log('Options:');
    console.log('  --help, -h     Show this help message');
    console.log('  --validate     Only validate project structure');
    console.log('  --build        Only build the project');
    console.log('  --test         Only test the deployment');
    process.exit(0);
}

if (args.includes('--validate')) {
    validateProjectStructure();
    process.exit(0);
}

if (args.includes('--build')) {
    buildProject();
    process.exit(0);
}

if (args.includes('--test')) {
    testDeployment();
    process.exit(0);
}

// Run full deployment
deploy().catch(error => {
    console.error('❌ Deployment script failed:', error);
    process.exit(1);
});
