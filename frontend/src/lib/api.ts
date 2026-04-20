type ApiResponse<T> = {
  success?: boolean;
  data: T;
  message?: string;
};

const buildUrl = (path: string) => {
  const baseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5169/api/v1').replace(/\/$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${baseUrl}${normalizedPath}`;
};

const getAuthHeaders = () => {
  const token = localStorage.getItem('mirath_access_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const request = async <T>(path: string, init?: RequestInit): Promise<ApiResponse<T>> => {
  const response = await fetch(buildUrl(path), {
    headers: {
      ...getAuthHeaders(),
      ...(init?.headers || {}),
    },
    ...init,
  });

  const contentType = response.headers.get('content-type') || '';
  const payload =
    contentType.includes('application/json')
      ? await response.json()
      : contentType.includes('application/pdf') || contentType.includes('application/zip')
        ? await response.blob()
        : await response.text();

  if (!response.ok) {
    const message =
      (typeof payload === 'object' && payload !== null && 'message' in payload && typeof payload.message === 'string' ? payload.message : null) ||
      (typeof payload === 'object' && payload !== null && 'error' in payload && typeof payload.error === 'string' ? payload.error : null) ||
      `API request failed with status ${response.status}`;
    throw new Error(message);
  }

  if (payload && typeof payload === 'object' && 'data' in payload) {
    return payload as ApiResponse<T>;
  }

  return { data: payload as T };
};

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: 'POST',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: 'PUT',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  delete: <T>(path: string) =>
    request<T>(path, {
      method: 'DELETE',
    }),
};
