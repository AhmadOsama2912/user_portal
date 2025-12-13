import request from '@/utils/request'

// API wrapper for supervisors endpoints in the user portal

/**
 * Create a new supervisor
 * @param {Object} data - Supervisor details (name, email, role, password, etc.)
 */
export const createSupervisor = (data) => request.post('/supervisors', data)

/**
 * List supervisors (unused for now)
 * @param {Object} params - Query parameters
 */
export const listSupervisors = (params) => request.get('/supervisors', { params })