import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// For Android Emulator use 10.0.2.2 to reach host machine
// For physical device or iOS simulator use 192.168.8.152
const API_URL = 'http://10.0.2.2:5000/api';

const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 10000,
});

// Add token to all requests
apiClient.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('userToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    console.log('🔴 API Error:', {
      message: error.message,
      status: error.response?.status,
      data: error.response?.data,
      code: error.code,
      url: error.config?.url,
    });
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  signup: async (name, email, password) => {
    return apiClient.post('/auth/signup', { name, email, password });
  },
  login: async (email, password) => {
    return apiClient.post('/auth/login', { email, password });
  },
  getMe: async () => {
    return apiClient.get('/auth/me');
  },
};

// Booking API
export const bookingAPI = {
  create: async (bookingData) => {
    return apiClient.post('/bookings', bookingData);
  },
  getAll: async () => {
    return apiClient.get('/bookings');
  },
  getById: async (id) => {
    return apiClient.get(`/bookings/${id}`);
  },
  update: async (id, bookingData) => {
    return apiClient.put(`/bookings/${id}`, bookingData);
  },
  delete: async (id) => {
    return apiClient.delete(`/bookings/${id}`);
  },
};

// Payment API
export const paymentAPI = {
  createOrder: async (bookingId, paymentGateway) => {
    return apiClient.post('/payments/create-order', { bookingId, paymentGateway });
  },
  verifyPayment: async (bookingId, orderId, paymentId, status) => {
    return apiClient.post('/payments/verify-payment', { bookingId, orderId, paymentId, status });
  },
  calculateCancellation: async (bookingId) => {
    return apiClient.post('/payments/calculate-cancellation', { bookingId });
  },
  cancelBooking: async (bookingId, cancellationReason) => {
    return apiClient.post('/payments/cancel-booking', { bookingId, cancellationReason });
  },
  getGateways: async () => {
    return apiClient.get('/payments/gateways');
  },
};
