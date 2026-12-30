import axios from 'axios';
import { runtimeConfig } from '../config/runtime';

export const BASE_URL = runtimeConfig.backendBase.replace(/\/$/, '');

const attachToken = (config: any) => {
  const token = localStorage.getItem('authToken') || localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = token;
  }
  return config;
};

const handleUnauthorized = (error: any) => {
  if (error.response?.status === 401) {
    localStorage.removeItem('authToken');
  }
  return Promise.reject(error);
};

export const publicAxios = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

export const publicAxiosMedia = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'multipart/form-data' },
});

export const privateAxios = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

privateAxios.interceptors.request.use(attachToken, (err) => Promise.reject(err));
privateAxios.interceptors.response.use((res) => res, handleUnauthorized);

export const privateAxios1 = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'multipart/form-data' },
});

privateAxios1.interceptors.request.use(attachToken, (err) => Promise.reject(err));
privateAxios1.interceptors.response.use((res) => res, handleUnauthorized);

export const mediaAxios = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'multipart/form-data' },
});

mediaAxios.interceptors.request.use(attachToken, (err) => Promise.reject(err));
mediaAxios.interceptors.response.use((res) => res, handleUnauthorized);
