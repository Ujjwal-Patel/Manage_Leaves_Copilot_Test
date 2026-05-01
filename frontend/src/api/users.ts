import client from './client';

export const getUsers = () => client.get('/api/users').then((r) => r.data);
