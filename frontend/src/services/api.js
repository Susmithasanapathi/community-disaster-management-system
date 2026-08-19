import axios from 'axios';

// Get API base URL from env or fallback to localhost
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const apiClient = axios.create({
  baseURL: `${API_BASE_URL}`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle token expiry / unauthorized requests
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear local storage on unauthorized
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('role');
      if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: async (userData) => {
    const response = await apiClient.post('/api/auth/register', userData);
    return response.data;
  },
  login: async (email, password) => {
    const response = await apiClient.post('/api/auth/login', { email, password });
    return response.data;
  },
  getMe: async () => {
    const response = await apiClient.get('/api/auth/me');
    return response.data;
  },
  updateVolunteerProfile: async (payload) => {
    const response = await apiClient.put('/api/auth/volunteer/profile', payload);
    return response.data;
  },
};

export const alertsAPI = {
  getAlerts: async (lat, lon, activeOnly = true) => {
    const params = { active_only: activeOnly };
    if (lat && lon) {
      params.lat = lat;
      params.lon = lon;
    }
    const response = await apiClient.get('/api/alerts', { params });
    return response.data;
  },
  createAlert: async (alertData) => {
    const response = await apiClient.post('/api/alerts', alertData);
    return response.data;
  },
  updateAlert: async (id, alertData) => {
    const response = await apiClient.put(`/api/alerts/${id}`, alertData);
    return response.data;
  },
  deactivateAlert: async (id) => {
    const response = await apiClient.delete(`/api/alerts/${id}`);
    return response.data;
  },
};

export const sheltersAPI = {
  getShelters: async (lat, lon, radius = 15) => {
    const params = {};
    if (lat && lon) {
      params.lat = lat;
      params.lon = lon;
      params.radius_km = radius;
    }
    const response = await apiClient.get('/api/shelters', { params });
    return response.data;
  },
  createShelter: async (shelterData) => {
    const response = await apiClient.post('/api/shelters', shelterData);
    return response.data;
  },
  updateShelter: async (id, shelterData) => {
    const response = await apiClient.put(`/api/shelters/${id}`, shelterData);
    return response.data;
  },
  updateOccupancy: async (id, currentOccupancy) => {
    const response = await apiClient.put(`/api/shelters/${id}/occupancy`, { current_occupancy: currentOccupancy });
    return response.data;
  },
  getFacilities: async (lat, lon, type = '') => {
    const params = { lat, lon };
    if (type) params.type = type;
    const response = await apiClient.get('/api/facilities', { params });
    return response.data;
  },
};

export const sosAPI = {
  createSos: async (description, latitude, longitude) => {
    const response = await apiClient.post('/api/sos', { description, latitude, longitude });
    return response.data;
  },
  getNearbySos: async (lat, lon, radius = 15) => {
    const response = await apiClient.get('/api/sos/nearby', { params: { lat, lon, radius_km: radius } });
    return response.data;
  },
  acceptSos: async (id) => {
    const response = await apiClient.post(`/api/sos/${id}/accept`);
    return response.data;
  },
  updateSosStatus: async (id, status) => {
    const response = await apiClient.post(`/api/sos/${id}/status`, { status });
    return response.data;
  },
  getMySos: async () => {
    const response = await apiClient.get('/api/sos/my-sos');
    return response.data;
  },
  getMyRescues: async () => {
    const response = await apiClient.get('/api/sos/my-rescues');
    return response.data;
  },
  adminGetAllSos: async () => {
    const response = await apiClient.get('/api/sos/admin/all');
    return response.data;
  },
  adminAssignSos: async (id, volunteerId) => {
    const response = await apiClient.post(`/api/sos/admin/${id}/assign/${volunteerId}`);
    return response.data;
  },
};

export const missingAPI = {
  createReport: async (formData) => {
    const response = await apiClient.post('/api/missing', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },
  getReports: async (statusFilter = 'MISSING') => {
    const response = await apiClient.get('/api/missing', { params: { status_filter: statusFilter } });
    return response.data;
  },
  getMyReports: async () => {
    const response = await apiClient.get('/api/missing/my-reports');
    return response.data;
  },
  markAsFound: async (id) => {
    const response = await apiClient.put(`/api/missing/${id}/found`);
    return response.data;
  },
};

export const aiAPI = {
  chatbotChat: async (message, history = []) => {
    const response = await apiClient.post('/api/ai/chatbot', { message, history });
    return response.data;
  },
  predictFloodRisk: async (data) => {
    const response = await apiClient.post('/api/ai/flood-risk', data);
    return response.data;
  },
  detectDamage: async (latitude, longitude, photoFile) => {
    const formData = new FormData();
    formData.append('latitude', latitude);
    formData.append('longitude', longitude);
    formData.append('photo', photoFile);
    
    const response = await apiClient.post('/api/ai/damage-detection', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },
  getDamageReports: async () => {
    const response = await apiClient.get('/api/ai/reports');
    return response.data;
  },
};

export const adminAPI = {
  listVolunteers: async () => {
    const response = await apiClient.get('/api/admin/volunteers');
    return response.data;
  },
  getAnalytics: async () => {
    const response = await apiClient.get('/api/admin/analytics');
    return response.data;
  },
  verifyVolunteer: async (id, status) => {
    const response = await apiClient.post(`/api/admin/volunteers/${id}/verify`, { status });
    return response.data;
  },
};

export default apiClient;
