import request from '@/utils/request'

// Create a new supervisor
export const createSupervisor = (data) => request.post('/supervisors', data)

// List users (role filter handled by backend: ?role=supervisor|manager)
export const listUsers = (params = {}) => request.get('/supervisors', { params })

// Update supervisor
export const updateSupervisor = (id, data) => request.put(`/supervisors/${id}`, data)

// Backward-compatible aliases
export const listSupervisors = (params = {}) => listUsers({ ...params, role: 'supervisor' })
export const fetchSupervisors = listSupervisors
export const fetchManagers = (params = {}) => listUsers({ ...params, role: 'manager' })
