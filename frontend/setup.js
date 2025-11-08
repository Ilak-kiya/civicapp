#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🚀 Setting up Civic Issues Reporter...\n');

// Create .env file if it doesn't exist
const envPath = path.join(__dirname, '.env');
if (!fs.existsSync(envPath)) {
  const envContent = `# Backend API URL
EXPO_PUBLIC_BACKEND_URL=http://localhost:8080

# App Configuration
EXPO_PUBLIC_APP_NAME=Civic Issues Reporter
EXPO_PUBLIC_APP_VERSION=1.0.0

# Map Configuration (optional)
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here

# Push Notifications (optional)
EXPO_PUBLIC_PUSH_NOTIFICATION_KEY=your_push_notification_key_here
`;
  
  fs.writeFileSync(envPath, envContent);
  console.log('✅ Created .env file with default configuration');
} else {
  console.log('ℹ️  .env file already exists');
}

// Check if all required dependencies are installed
const packageJsonPath = path.join(__dirname, 'package.json');
if (fs.existsSync(packageJsonPath)) {
  const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
  const requiredDeps = [
    'expo',
    'react',
    'react-native',
    '@react-navigation/native',
    '@react-navigation/bottom-tabs',
    'expo-router'
  ];
  
  const missingDeps = requiredDeps.filter(dep => 
    !packageJson.dependencies[dep] && !packageJson.devDependencies[dep]
  );
  
  if (missingDeps.length > 0) {
    console.log('❌ Missing required dependencies:', missingDeps.join(', '));
    console.log('   Run: npm install');
  } else {
    console.log('✅ All required dependencies are installed');
  }
}

// Create directories if they don't exist
const directories = [
  'assets/images',
  'assets/icons',
  'components/ui',
  'constants',
  'types',
  'services',
  'utils'
];

directories.forEach(dir => {
  const dirPath = path.join(__dirname, dir);
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
    console.log(`✅ Created directory: ${dir}`);
  }
});

console.log('\n🎉 Setup complete! Next steps:');
console.log('1. Update the .env file with your backend URL');
console.log('2. Run: npm start');
console.log('3. Open the app in Expo Go or simulator');
console.log('\n📖 Check README.md for detailed setup instructions');