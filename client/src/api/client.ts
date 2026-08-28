import axios from 'axios';
import { getToken, clearAuth } from './auth'

const apiBaseUrl = `${window.location.protocol}//${window.location.hostname}:3000/api`;

export const api = axios.create({
    baseURL: apiBaseUrl,
});

api.interceptors.request.use((config) => {
    const token = getToken();
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            clearAuth();
        }
        return Promise.reject(error);
    }
);