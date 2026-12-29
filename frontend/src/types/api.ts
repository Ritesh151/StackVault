export interface ApiErrorDetail {
  field?: string;
  message: string;
  type?: string;
}

export interface ApiErrorBody {
  code: string;
  details?: ApiErrorDetail[] | Record<string, unknown> | null;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T | null;
  error?: ApiErrorBody;
}

export class ApiRequestError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: ApiErrorDetail[] | Record<string, unknown> | null;

  constructor(
    message: string,
    status: number,
    code = 'REQUEST_FAILED',
    details?: ApiErrorDetail[] | Record<string, unknown> | null
  ) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}
