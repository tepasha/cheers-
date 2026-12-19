/** Конфігурація Metro з інтеграцією Sentry для підготовки JavaScript-бандлів. */

const { getSentryExpoConfig } = require('@sentry/react-native/metro');
module.exports = getSentryExpoConfig(__dirname);
