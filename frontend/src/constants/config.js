// Prefer runtime-provided API URL (Expo), else fall back to sensible defaults.
// For local Postman testing use: http://localhost:5000/api
const DEFAULT_DEV_API_URL = 'http://localhost:5000/api';
const DEFAULT_PROD_API_URL = 'https://cinepass-backend-0d9r.onrender.com/api';

const config = {
  API_URL:
    process.env.EXPO_PUBLIC_API_URL ||
    (typeof __DEV__ !== 'undefined' && __DEV__ ? DEFAULT_DEV_API_URL : DEFAULT_PROD_API_URL),
};

export default config;