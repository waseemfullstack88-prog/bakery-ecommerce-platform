// TEMPORARY doc-generation aid: @stripe/stripe-react-native has no web target,
// which breaks `expo start --web` (already declared in package.json). This
// passthrough stub lets the web bundle build for screenshot capture only.
const React = require('react');
module.exports = {
  StripeProvider: ({ children }) => children,
};
