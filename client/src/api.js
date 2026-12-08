// All communication with the backend lives here.
// Components call these functions instead of using fetch directly.

const BASE_URL = import.meta.env.VITE_API_URL || ''; // '' = same origin (Vite proxy)

async function request(path, options = {}) {
  const response = await fetch(`${BASE_URL}/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    // Pass the server's message and per-field details up to the UI.
    const error = new Error(data.error || `Request failed (${response.status})`);
    error.details = data.details;
    throw error;
  }
  return data;
}

export const getFurniture = () => request('/furniture');

export const getTextures = () => request('/textures');

export const saveConfiguration = (id, config) =>
  request(`/furniture/${id}/configuration`, {
    method: 'PUT',
    body: JSON.stringify(config),
  });

export const resetConfiguration = (id) =>
  request(`/furniture/${id}/configuration`, { method: 'DELETE' });
