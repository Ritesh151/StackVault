import { apiRequest } from '@/lib/api-client';
import type { AuthUserData, LoginCredentials, User } from '@/types/auth';

export const authService = {
  async login(credentials: LoginCredentials): Promise<User> {
    const response = await apiRequest<AuthUserData>('/api/v1/auth/login', {
      method: 'POST',
      body: {
        email: credentials.email.trim(),
        password: credentials.password,
      },
    });
    if (!response.data?.user) {
      throw new Error('Authentication response did not include user profile.');
    }
    return response.data.user;
  },

  async logout(): Promise<void> {
    await apiRequest<null>('/api/v1/auth/logout', {
      method: 'POST',
    });
  },

  async getCurrentUser(): Promise<User> {
    const response = await apiRequest<AuthUserData>('/api/v1/auth/me', {
      method: 'GET',
    });
    if (!response.data?.user) {
      throw new Error('User profile missing from response.');
    }
    return response.data.user;
  },
};
