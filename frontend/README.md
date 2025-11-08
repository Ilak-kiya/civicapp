# Civic Issues Reporter - React Native App

A modern React Native mobile application for reporting and tracking civic issues in communities. Built with Expo, TypeScript, and modern React Native practices.

## Features

### Core Functionality
- **User Authentication**: Login/Register with secure authentication
- **Issue Reporting**: Report civic issues with photos, voice notes, and location
- **Interactive Map**: Explore issues on a map with status indicators
- **Community Voting**: Vote on issues to show community support
- **Real-time Updates**: Track issue status changes and community activity
- **Category Filtering**: Filter issues by categories (Transportation, Utilities, Safety, etc.)

### User Experience
- **Bottom Tab Navigation**: Intuitive navigation between main screens
- **Modern UI Design**: Clean, accessible interface following iOS/Android design guidelines
- **Responsive Design**: Optimized for different screen sizes
- **Offline Support**: Basic offline functionality with data caching
- **Push Notifications**: Stay updated on issue status changes

### Technical Features
- **TypeScript**: Full type safety throughout the application
- **Expo Router**: File-based routing system
- **React Navigation**: Smooth navigation transitions
- **Async Storage**: Local data persistence
- **Location Services**: GPS integration for issue reporting
- **Camera Integration**: Photo capture and gallery selection
- **Audio Recording**: Voice note attachments
- **Maps Integration**: Interactive map with custom markers

## Project Structure

```
frontend/
├── app/                    # App screens and navigation
│   ├── (tabs)/            # Tab navigation screens
│   │   ├── index.tsx      # Home screen
│   │   ├── explore.tsx    # Map exploration screen
│   │   ├── report.tsx     # Issue reporting screen
│   │   ├── activity.tsx   # Activity feed screen
│   │   ├── profile.tsx    # User profile screen
│   │   └── _layout.tsx    # Tab navigation layout
│   ├── auth.tsx           # Authentication screen
│   ├── index.tsx          # App entry point
│   └── _layout.tsx        # Root navigation layout
├── components/            # Reusable components
│   └── ui/               # UI components
│       ├── Button.tsx    # Custom button component
│       └── Card.tsx      # Card component
├── constants/            # App constants
│   └── Colors.ts         # Color theme constants
├── assets/              # Static assets
├── types/               # TypeScript type definitions
└── services/            # API and external services
```

## Installation & Setup

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Expo CLI
- iOS Simulator (for iOS development)
- Android Studio/Emulator (for Android development)

### Installation Steps

1. **Install dependencies**
   ```bash
   cd frontend
   npm install
   ```

2. **Set up environment variables**
   Create a `.env` file in the frontend directory:
   ```
   EXPO_PUBLIC_BACKEND_URL=http://your-backend-url:8080
   ```

3. **Start the development server**
   ```bash
   npm start
   ```

4. **Run on device/simulator**
   - iOS: Press `i` in the terminal or scan QR code with Expo Go
   - Android: Press `a` in the terminal or scan QR code with Expo Go

## Key Dependencies

### Core Framework
- **expo**: ~54.0.9 - Expo SDK for React Native development
- **react**: 19.0.0 - React library
- **react-native**: 0.79.5 - React Native framework

### Navigation
- **@react-navigation/native**: ^7.1.6 - Navigation library
- **@react-navigation/bottom-tabs**: ^7.3.10 - Bottom tab navigation
- **@react-navigation/stack**: ^7.4.8 - Stack navigation
- **expo-router**: ~5.1.4 - File-based routing

### UI & Styling
- **@expo/vector-icons**: ^14.1.0 - Icon library
- **react-native-safe-area-context**: 5.4.0 - Safe area handling
- **expo-blur**: ~14.1.5 - Blur effects

### Device Features
- **expo-camera**: ^17.0.8 - Camera integration
- **expo-image-picker**: ^17.0.8 - Image selection
- **expo-location**: ^19.0.7 - GPS and location services
- **expo-av**: ^16.0.7 - Audio recording
- **react-native-maps**: ^1.26.6 - Map integration

### Data & Storage
- **@react-native-async-storage/async-storage**: ^2.2.0 - Local storage
- **zustand**: ^5.0.8 - State management
- **react-hook-form**: ^7.63.0 - Form handling

## API Integration

The app is designed to work with a REST API backend. Key endpoints expected:

### Authentication
- `POST /api/users/register` - User registration
- `POST /api/users/login` - User login

### Issues
- `GET /api/issues` - Get all issues
- `POST /api/issues` - Create new issue
- `POST /api/issues/{id}/vote` - Vote on issue

### Categories
- `GET /api/categories` - Get issue categories
- `POST /api/categories/init` - Initialize default categories

## Connecting Real APIs

To connect real APIs instead of mock services:

1. **Update API Base URL**
   ```typescript
   const API_BASE_URL = 'https://your-production-api.com/api';
   ```

2. **Add Authentication Headers**
   ```typescript
   const config: RequestInit = {
     headers: { 
       'Content-Type': 'application/json',
       'Authorization': `Bearer ${token}` // Add auth token
     },
     ...options,
   };
   ```

3. **Handle Error States**
   ```typescript
   try {
     const response = await fetch(url, config);
     if (!response.ok) {
       throw new Error(`HTTP ${response.status}`);
     }
     return await response.json();
   } catch (error) {
     // Handle network errors, timeouts, etc.
     throw error;
   }
   ```

4. **Add Loading States**
   - Implement proper loading indicators
   - Add retry mechanisms for failed requests
   - Cache data for offline usage

## Building for Production

### iOS Build
```bash
expo build:ios
```

### Android Build
```bash
expo build:android
```

### Expo Application Services (EAS)
```bash
npm install -g @expo/eas-cli
eas build --platform all
```

## Design System

The app follows a consistent design system:

### Colors
- Primary: #007AFF (iOS Blue)
- Success: #34C759 (Green)
- Warning: #FF9500 (Orange)
- Error: #FF3B30 (Red)
- Text: #1C1C1E (Near Black)
- Background: #F8F9FA (Light Gray)

### Typography
- Headers: System font, bold weights
- Body text: System font, regular weights
- Consistent font sizes: 12, 14, 16, 18, 20, 24, 28px

### Spacing
- Base unit: 4px
- Common spacing: 8, 12, 16, 20, 24, 32px
- Consistent margins and padding

## Accessibility

The app includes accessibility features:
- Screen reader support
- High contrast mode compatibility
- Touch target sizing (minimum 44px)
- Semantic labeling for UI elements
- Keyboard navigation support

## Performance Optimizations

- Image optimization and caching
- Lazy loading for large lists
- Efficient re-rendering with React.memo
- Optimized bundle size with tree shaking
- Background task handling for location services

## Contributing

1. Follow TypeScript best practices
2. Use consistent naming conventions
3. Add proper error handling
4. Include accessibility features
5. Test on both iOS and Android
6. Follow the existing code style

## License

This project is licensed under the MIT License.