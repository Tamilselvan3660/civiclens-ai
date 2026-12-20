import api from './client';

export const metaApi = {
  health: () => api.get('/public/health').then((r) => r.data),
  categories: () => api.get('/public/categories').then((r) => r.data),
  departments: () => api.get('/public/departments').then((r) => r.data),
};

export const complaintApi = {
  create: (payload) => api.post('/complaints', payload).then((r) => r.data),
  uploadMedia: (id, mediaType, files) => {
    const fd = new FormData();
    fd.append('mediaType', mediaType);
    files.forEach((f) => fd.append('files', f));
    return api.post(`/complaints/${id}/media`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data);
  },
  getMyComplaints: (params) => api.get('/complaints/my', { params }).then((r) => r.data),
  getMyStats: () => api.get('/complaints/my/stats').then((r) => r.data),
  getById: (id) => api.get(`/complaints/${id}`).then((r) => r.data),
  rate: (id, payload) => api.post(`/complaints/${id}/rate`, payload).then((r) => r.data),
  trackList: (q) => api.get('/complaints/track', { params: q ? { q } : {} }).then((r) => r.data),
  trackByToken: (token) => api.get(`/complaints/track/${encodeURIComponent(token)}`).then((r) => r.data),
  similar: (token) => api.get(`/complaints/similar/${encodeURIComponent(token)}`).then((r) => r.data),
};

export const officerApi = {
  getComplaints: (params) => api.get('/officer/complaints', { params }).then((r) => r.data),
  updateStatus: (id, payload) => api.patch(`/officer/complaints/${id}/status`, payload).then((r) => r.data),
  uploadProof: (id, mediaType, files) => {
    const fd = new FormData();
    fd.append('mediaType', mediaType);
    files.forEach((f) => fd.append('files', f));
    return api.post(`/officer/complaints/${id}/proof`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data);
  },
};

export const adminApi = {
  getStats: () => api.get('/admin/stats').then((r) => r.data),
  getComplaints: (params) => api.get('/admin/complaints', { params }).then((r) => r.data),
  assignOfficer: (id, payload) => api.post(`/admin/complaints/${id}/assign`, payload).then((r) => r.data),
  updateStatus: (id, payload) => api.patch(`/admin/complaints/${id}/status`, payload).then((r) => r.data),
  getCitizens: () => api.get('/admin/citizens').then((r) => r.data),
  getOfficers: () => api.get('/admin/officers').then((r) => r.data),
  createOfficer: (payload) => api.post('/admin/officers', payload).then((r) => r.data),
  toggleUserStatus: (id, active) => api.patch(`/admin/users/${id}/status`, { active }).then((r) => r.data),
};

export const notificationApi = {
  list: () => api.get('/notifications').then((r) => r.data),
  unreadCount: () => api.get('/notifications/unread-count').then((r) => r.data),
  markRead: (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => api.post('/notifications/read-all').then((r) => r.data),
};

