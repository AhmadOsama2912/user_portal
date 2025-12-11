// src/api/media.js
import request from '@/utils/request'

/**
 * List media files for the current user. Supports optional query params (e.g., pagination).
 */
export const listMedia = (params) =>
  request({ url: '/media', method: 'get', params })

/**
 * Upload a new media file. Accepts a File object; the backend infers type (image/video).
 */
export const uploadMedia = (file) => {
  const fd = new FormData()
  fd.append('file', file)
  return request({ url: '/media', method: 'post', data: fd })
}

/**
 * Delete a media item by ID.
 */
export const deleteMedia = (id) =>
  request({ url: `/media/${id}`, method: 'delete' })
