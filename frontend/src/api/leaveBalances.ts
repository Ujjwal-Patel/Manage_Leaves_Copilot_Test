import client from './client';

export const getMyBalances = () => client.get('/api/leave-balances').then((r) => r.data);

export const getBalancesForUser = (userId: string) =>
  client.get(`/api/leave-balances/${userId}`).then((r) => r.data);
