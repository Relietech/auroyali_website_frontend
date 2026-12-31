const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000/api').replace(/\/+$/, '');

const TOKEN_KEY = 'auroyali_admin_token';
const ADMIN_KEY = 'auroyali_admin_user';
export const AUTH_EVENT = 'auroyali_auth_changed';

export function getApiBaseUrl() {
  return API_BASE_URL;
}

export function resolveMediaUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) return trimmed;

  let apiOrigin = '';
  try {
    apiOrigin = new URL(API_BASE_URL).origin;
  } catch {
    return trimmed;
  }

  if (trimmed.startsWith('/storage/')) {
    return `${apiOrigin}${trimmed}`;
  }
  if (trimmed.startsWith('storage/')) {
    return `${apiOrigin}/${trimmed}`;
  }
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(trimmed)) {
    return trimmed.replace(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i, apiOrigin);
  }
  return trimmed;
}

export function getAuthToken() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredAdmin() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(ADMIN_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setAuthSession(token, admin) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(ADMIN_KEY, JSON.stringify(admin || null));
  window.dispatchEvent(new CustomEvent(AUTH_EVENT, { detail: { authenticated: true, admin } }));
}

export function clearAuthSession() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ADMIN_KEY);
  window.dispatchEvent(new CustomEvent(AUTH_EVENT, { detail: { authenticated: false, admin: null } }));
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, auth = false, headers = {} } = options;
  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;

  const requestHeaders = { ...headers };
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  if (!isFormData && body !== undefined && !requestHeaders['Content-Type']) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  if (auth) {
    const token = getAuthToken();
    if (token) {
      requestHeaders['Authorization'] = `Bearer ${token}`;
    }
  }

  const response = await fetch(url, {
    method,
    headers: requestHeaders,
    body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (response.status === 401 && auth) {
    clearAuthSession();
  }

  if (!response.ok || (payload && payload.success === false)) {
    const message = payload?.message || `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    error.payload = payload;
    throw error;
  }

  return payload;
}

export async function loginAdmin(email, password) {
  const res = await apiRequest('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  if (res?.data?.token) {
    setAuthSession(res.data.token, res.data.admin);
  }
  return res.data;
}

export async function fetchCurrentAdmin() {
  const res = await apiRequest('/auth/me', { auth: true });
  return res.data;
}

export async function requestAdminPasswordReset(email) {
  return apiRequest('/auth/forgot-password', {
    method: 'POST',
    body: { email },
  });
}

export async function verifyAdminResetCode(email, code) {
  return apiRequest('/auth/verify-reset-code', {
    method: 'POST',
    body: { email, code },
  });
}

export async function resetAdminPassword({ email, code, password, password_confirmation }) {
  return apiRequest('/auth/reset-password', {
    method: 'POST',
    body: { email, code, password, password_confirmation },
  });
}

export async function uploadFileToApi(file, folder = 'images') {
  const formData = new FormData();
  formData.append('file', file);
  const res = await apiRequest(`/admin/upload?folder=${encodeURIComponent(folder)}`, {
    method: 'POST',
    body: formData,
    auth: true,
  });
  if (res?.data?.url) {
    return { ...res.data, url: resolveMediaUrl(res.data.url) };
  }
  return res.data;
}

export async function uploadImageOrDataUrl(file, maxDimension = 1920, quality = 0.85) {
  if (!file) throw new Error('No file provided');
  if (!file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file (JPG, PNG, WebP, SVG)');
  }

  if (getAuthToken()) {
    try {
      const uploaded = await uploadFileToApi(file, 'images');
      if (uploaded?.url) {
        return uploaded.url;
      }
    } catch (err) {
      console.warn('Backend image upload failed, falling back to local DataURL:', err.message);
    }
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(e.target.result);
      img.src = e.target.result;
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}
