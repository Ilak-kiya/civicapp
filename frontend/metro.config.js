// metro.config.js
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Fix Windows path handling and anonymous imports
config.resolver.platforms = ['native', 'web', 'android', 'ios'];
config.resolver.alias = {
  'react-native-maps': 'react-native-web-maps',
};

// Handle require.context for web
config.resolver.resolverMainFields = ['react-native', 'browser', 'main'];
config.transformer.getTransformOptions = async () => ({
  transform: {
    experimentalImportSupport: false,
    inlineRequires: false,
  },
});

// Reduce workers and fix cache
config.maxWorkers = 2;
config.resetCache = true;

module.exports = config;
