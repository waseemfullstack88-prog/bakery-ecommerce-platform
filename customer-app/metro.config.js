// TEMPORARY doc-generation aid: aliases @stripe/stripe-react-native to a
// passthrough stub on web only, so `expo start --web` can bundle for
// screenshot capture. Native (Android/iOS) resolution is untouched.
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

const upstreamResolveRequest = config.resolver.resolveRequest;
const FIREBASE_CONFIG_TARGET = path.resolve(__dirname, 'src/firebase/config.js');
const FIREBASE_CONFIG_MOCK = path.resolve(__dirname, '__mocks__/firebase-config-web.js');

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === 'web' && moduleName === '@stripe/stripe-react-native') {
    return {
      filePath: path.resolve(__dirname, '__mocks__/stripe-web-mock.js'),
      type: 'sourceFile',
    };
  }
  const resolved = upstreamResolveRequest
    ? upstreamResolveRequest(context, moduleName, platform)
    : context.resolveRequest(context, moduleName, platform);
  if (platform === 'web' && resolved.type === 'sourceFile' && resolved.filePath === FIREBASE_CONFIG_TARGET) {
    return { filePath: FIREBASE_CONFIG_MOCK, type: 'sourceFile' };
  }
  return resolved;
};

module.exports = config;
