const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'UNKNOWN_ERROR', details = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request(path, options = {}) {
  let response;

  try {
    response = await fetch(`${API_BASE}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });
  } catch {
    throw new ApiError(
      'Unable to reach the NoteSpace server. Please verify that the backend is running.',
      { status: 0, code: 'NETWORK_ERROR' }
    );
  }

  let body = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      body = await response.json();
    } catch {
      body = null;
    }
  }

  if (!response.ok) {
    const errorInfo = body?.error;
    throw new ApiError(
      errorInfo?.message || `Request failed with status ${response.status}.`,
      {
        status: response.status,
        code: errorInfo?.code || 'REQUEST_FAILED',
        details: errorInfo?.details || null,
      }
    );
  }

  return body;
}

export async function fetchNotes() {
  const payload = await request('/api/notes', { method: 'GET' });
  return payload.data;
}

export async function fetchNoteById(id) {
  const payload = await request(`/api/notes/${id}`, { method: 'GET' });
  return payload.data;
}

export async function createNote({ title, content, isPinned }) {
  const payload = await request('/api/notes', {
    method: 'POST',
    body: JSON.stringify({
      title,
      content,
      ...(typeof isPinned === 'boolean' ? { isPinned } : {}),
    }),
  });
  return payload.data;
}

export async function updateNote(id, { title, content }) {
  const payload = await request(`/api/notes/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ title, content }),
  });
  return payload.data;
}

export async function setNotePinned(id, isPinned) {
  const payload = await request(`/api/notes/${id}/pin`, {
    method: 'PATCH',
    body: JSON.stringify({ isPinned }),
  });
  return payload.data;
}

export async function duplicateNote(id) {
  const payload = await request(`/api/notes/${id}/duplicate`, {
    method: 'POST',
  });
  return payload.data;
}

export async function deleteNote(id) {
  const payload = await request(`/api/notes/${id}`, {
    method: 'DELETE',
  });
  return payload.data;
}
