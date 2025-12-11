// src/api/self.js
import request from '@/utils/request'

/**
 * Fetch summary metrics for the current user. Returns counts of screens, playlists, etc.
 * Backend endpoint: GET /self/summary
 */
export const getSelfSummary = () => request({ url: '/self/summary', method: 'get' })

/**
 * Fetch limits information for the current user (e.g., maximum screens).
 * Backend endpoint: GET /self/limits
 */
export const getSelfLimits = () => request({ url: '/self/limits', method: 'get' })
