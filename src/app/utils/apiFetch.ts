const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  'https://dev.api.ecosystem.jovianex.com';

const API_BASE_URL = `${API_URL}/api/v1`;

export async function apiFetch(
  endpoint: string,
  options: RequestInit = {},
): Promise<Response> {
  const isFormData = options.body instanceof FormData;

  const headers = new Headers(options.headers);

  headers.set('Accept', 'application/json');

  if (!isFormData && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const url = `${API_BASE_URL}${endpoint}`;

  console.log('🌐 API:', options.method || 'GET', url);

  // ============================================
  // Original Request
  // ============================================

  let response = await fetch(url, {
    ...options,

    // HTTP-only session cookie
    credentials: 'include',

    headers,
  });

  console.log('⬅️ API Status:', response.status);

  // ============================================
  // Success / non-401
  // ============================================

  if (response.status !== 401) {
    return response;
  }

  // ============================================
  // NEVER refresh these endpoints
  // ============================================

  const noRefreshEndpoints = [
    '/auth/login',
    '/auth/logout',
    '/auth/refresh',
    '/auth/sessions',
    '/auth/session',
  ];

  if (noRefreshEndpoints.includes(endpoint)) {
    return response;
  }

  // ============================================
  // Access/session expired
  // ============================================

  console.log('🔄 Session expired. Refreshing...');

  try {
    const refreshResponse = await fetch(
      `${API_BASE_URL}/auth/refresh`,
      {
        method: 'POST',
        credentials: 'include',
        headers: {
          Accept: 'application/json',
        },
      },
    );

    console.log(
      '🔄 Refresh status:',
      refreshResponse.status,
    );

    // ==========================================
    // Refresh failed
    // ==========================================

    if (!refreshResponse.ok) {
      console.log('❌ Session refresh failed.');

      // Do NOT redirect here.
      // The calling page decides what to do.
      return response;
    }

    console.log('✅ Session refreshed successfully.');

    // ==========================================
    // Retry original request
    // ==========================================

    response = await fetch(url, {
      ...options,

      credentials: 'include',

      headers,
    });

    console.log(
      '🔁 Retry status:',
      response.status,
    );

    return response;
  } catch (error) {
    console.error(
      '❌ Session refresh request failed:',
      error,
    );

    // Let the calling page handle authentication failure.
    return response;
  }
}