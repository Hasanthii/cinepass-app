import axios from 'axios';
import config from '../constants/config';

const API = axios.create({
  baseURL: config.API_URL,
});

export default API;