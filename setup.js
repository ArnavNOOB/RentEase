#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🚀 Setting up RentEase...\n');

// Check if .env exists
if (!fs.existsSync('.env')) {
    console.log('📝 Creating .env file from template...');
    if (fs.existsSync('env.example')) {
        fs.copyFileSync('env.example', '.env');
        console.log('✅ .env file created. Please update it with your database credentials.\n');
    } else {
        console.log('❌ env.example file not found!\n');
        process.exit(1);
    }
} else {
    console.log('✅ .env file already exists.\n');
}

// Create uploads directory
const uploadsDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadsDir)) {
    console.log('📁 Creating uploads directory...');
    fs.mkdirSync(uploadsDir, { recursive: true });
    console.log('✅ Uploads directory created.\n');
} else {
    console.log('✅ Uploads directory already exists.\n');
}

// Check if node_modules exists
if (!fs.existsSync('node_modules')) {
    console.log('📦 Installing dependencies...');
    try {
        execSync('npm install', { stdio: 'inherit' });
        console.log('✅ Dependencies installed.\n');
    } catch (error) {
        console.log('❌ Failed to install dependencies:', error.message);
        process.exit(1);
    }
} else {
    console.log('✅ Dependencies already installed.\n');
}

console.log('🎉 Setup completed successfully!\n');
console.log('Next steps:');
console.log('1. Update your .env file with database credentials');
console.log('2. Create your MySQL database: CREATE DATABASE rentease_db;');
console.log('3. Run: npm run seed (to populate with sample data)');
console.log('4. Run: npm start (to start the application)');
console.log('5. Open: http://localhost:3000\n');
console.log('Sample accounts will be available after running npm run seed:');
console.log('- Tenant: john@example.com / password123');
console.log('- Owner: mike@example.com / password123');
console.log('- Admin: admin@example.com / password123\n');
