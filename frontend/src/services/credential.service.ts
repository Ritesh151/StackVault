import { apiRequest } from '@/lib/api-client';
import type {
  Credential,
  CredentialPayload,
  CredentialRevealData,
} from '@/types/credential';

export const credentialService = {
  async list(projectId: string): Promise<Credential[]> {
    const response = await apiRequest<Credential[]>(
      `/api/v1/projects/${projectId}/credentials`,
      { method: 'GET' }
    );
    return response.data ?? [];
  },

  async create(
    projectId: string,
    payload: CredentialPayload
  ): Promise<Credential> {
    const response = await apiRequest<Credential>(
      `/api/v1/projects/${projectId}/credentials`,
      {
        method: 'POST',
        body: payload,
      }
    );
    if (!response.data) {
      throw new Error('Created credential payload was empty.');
    }
    return response.data;
  },

  async update(
    projectId: string,
    credentialId: string,
    payload: CredentialPayload
  ): Promise<Credential> {
    const response = await apiRequest<Credential>(
      `/api/v1/projects/${projectId}/credentials/${credentialId}`,
      {
        method: 'PUT',
        body: payload,
      }
    );
    if (!response.data) {
      throw new Error('Updated credential payload was empty.');
    }
    return response.data;
  },

  async delete(projectId: string, credentialId: string): Promise<void> {
    await apiRequest<null>(
      `/api/v1/projects/${projectId}/credentials/${credentialId}`,
      { method: 'DELETE' }
    );
  },

  async reveal(
    projectId: string,
    credentialId: string,
    currentPassword: string
  ): Promise<CredentialRevealData> {
    const response = await apiRequest<CredentialRevealData>(
      `/api/v1/projects/${projectId}/credentials/${credentialId}/reveal`,
      {
        method: 'POST',
        body: { current_password: currentPassword },
      }
    );
    if (!response.data) {
      throw new Error('Credential reveal payload was empty.');
    }
    return response.data;
  },
};
