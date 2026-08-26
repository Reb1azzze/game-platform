import { io } from 'socket.io-client';
import { getToken } from './auth';

export const socket = io(import.meta.env.VITE_API_URL || 'http://localhost:3000');

export function sendAuthToken() {
    const token = getToken();
    if (token) {
        socket.emit('auth:token', { token });
    }
}

socket.on('connect', sendAuthToken);