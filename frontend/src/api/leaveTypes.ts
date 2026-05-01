import client from './client';

export const getLeaveTypes = () => client.get('/api/leave-types').then((r) => r.data);
