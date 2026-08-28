import { io } from 'socket.io-client';
import { getToken } from './auth';

const socketUrl = `${window.location.protocol}//${window.location.hostname}:3000`;
export const socket = io(socketUrl);

export function sendAuthToken() {
    const token = getToken();
    if (token) {
        socket.emit('auth:token', { token });
    }
}

socket.on('connect', sendAuthToken);