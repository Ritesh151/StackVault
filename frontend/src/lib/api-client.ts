import { env } from '@/config/env';
import { ApiRequestError, type ApiResponse } from '@/types/api';

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  const { body, headers, ...rest } = options;
  const url = `${env.apiBaseUrl}${path.startsWith('/') ? path : `/${path}`}`;
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  let response: Response;
  try {
    response = await fetch(url, {
      ...rest,
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        ...(!isFormData && body !== undefined
          ? { 'Content-Type': 'application/json' }
          : {}),
        ...headers,
      },
      body: isFormData
        ? body
        : body !== undefined
          ? JSON.stringify(body)
          : undefined,
    });
  } catch {
    throw new ApiRequestError(
      'Unable to reach the server. Please verify the backend service is running.',
      0,
      'NETWORK_ERROR'
    );
  }

  let parsed: ApiResponse<T> | null = null;
  try {
    parsed = (await response.json()) as ApiResponse<T>;
  } catch {
    parsed = null;
  }

  if (!response.ok || (parsed && parsed.success === false)) {
    const message =
      parsed?.message || `Request failed with status ${response.status}.`;
    const code = parsed?.error?.code || `HTTP_${response.status}`;
    const details = parsed?.error?.details;
    throw new ApiRequestError(message, response.status, code, details);
  }

  if (!parsed) {
    throw new ApiRequestError(
      'Received an invalid response from the server.',
      response.status,
      'INVALID_RESPONSE'
    );
  }

  return parsed;
}

export function buildMediaUrl(imageUrl: string | null | undefined): string | null {
  if (!imageUrl) return null;
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }
  const normalized = imageUrl.startsWith('/') ? imageUrl : `/${imageUrl}`;
  return `${env.apiBaseUrl}${normalized}`;
}
