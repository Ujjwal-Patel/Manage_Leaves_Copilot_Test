import client from './client';

export const login = (email: string, password: string) =>
  client.post('/api/auth/login', { email, password }).then((r) => r.data);

export const getMe = () => client.get('/api/auth/me').then((r) => r.data);
