import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../constants/config';

const API = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
API.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
API.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response && error.response.status === 401) {
      // Handle unauthorized (e.g., redirect to login or clear token)
      await AsyncStorage.removeItem('token');
      await AsyncStorage.removeItem('user');
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (email, password) => API.post('/auth/login', { email, password }),
  signup: (name, email, password) => API.post('/auth/signup', { name, email, password }),
};

export const bookingAPI = {
  getAll: () => API.get('/bookings'),
  getMy: () => API.get('/bookings/my'),
  getById: (id) => API.get(`/bookings/${id}`),
  create: (data) => API.post('/bookings', data),
  update: (id, data) => API.put(`/bookings/${id}`, data),
  delete: (id) => API.delete(`/bookings/${id}`),
};

export default API;
