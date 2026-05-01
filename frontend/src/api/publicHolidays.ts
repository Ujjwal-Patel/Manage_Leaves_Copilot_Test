import client from './client';

export const getPublicHolidays = () => client.get('/api/public-holidays').then((r) => r.data);
