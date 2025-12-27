import api from './api';

export const requestService = {
  getAll: (params) => api.get('/requests', { params }),
  getById: (id) => api.get(`/requests/${id}`),
  getEquipmentDetails: (equipmentId) => api.get(`/requests/equipment/${equipmentId}/details`),
  create: (data) => api.post('/requests', data),
  update: (id, data) => api.put(`/requests/${id}`, data),
  delete: (id) => api.delete(`/requests/${id}`),
  updateStage: (id, stage) => api.patch(`/requests/${id}/stage`, { stage }),
  updateCompletion: (id, data) => api.patch(`/requests/${id}/completion`, data),
  getCountByEquipment: (equipmentId, stage) => {
    const params = stage ? { stage } : {};
    return api.get(`/requests/equipment/${equipmentId}/count`, { params });
  },
  getByEquipment: (equipmentId, stage) => {
    const params = stage ? { stage } : {};
    return api.get(`/requests/equipment/${equipmentId}`, { params });
  },
  accept: (id) => api.post(`/requests/${id}/accept`),
  decline: (id) => api.post(`/requests/${id}/decline`),
  sendTicket: (id) => api.post(`/requests/${id}/send-ticket`),
  startWork: (id) => api.post(`/requests/${id}/start-work`),
  endWork: (id) => api.post(`/requests/${id}/end-work`),
};
