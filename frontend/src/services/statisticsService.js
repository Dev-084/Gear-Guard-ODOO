import api from './api';

export const statisticsService = {
  getDashboardStats: () => api.get('/statistics/dashboard'),
  getReportsStats: () => api.get('/statistics/reports'),
};

