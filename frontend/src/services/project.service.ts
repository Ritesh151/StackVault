import { apiRequest } from '@/lib/api-client';
import type {
  DbUriRevealData,
  Project,
  ProjectAuditLog,
  ProjectListData,
  ProjectListQuery,
  ProjectPayload,
} from '@/types/project';

export const projectService = {
  async uploadImage(file: File): Promise<string> {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiRequest<{ image_url: string }>(
      '/api/v1/projects/upload-image',
      {
        method: 'POST',
        body: formData,
      }
    );
    if (!response.data?.image_url) {
      throw new Error('Image upload did not return an image URL.');
    }
    return response.data.image_url;
  },

  async list(params: ProjectListQuery = {}): Promise<ProjectListData> {
    const query = new URLSearchParams();
    if (params.search?.trim()) query.set('search', params.search.trim());
    if (params.status) query.set('status', params.status);
    if (params.frontend_tech) query.set('frontend_tech', params.frontend_tech);
    if (params.backend_tech) query.set('backend_tech', params.backend_tech);
    if (params.database_tech) query.set('database_tech', params.database_tech);
    if (params.sort) query.set('sort', params.sort);
    if (params.page) query.set('page', String(params.page));
    if (params.page_size) query.set('page_size', String(params.page_size));

    const qs = query.toString();
    const response = await apiRequest<ProjectListData>(
      `/api/v1/projects${qs ? `?${qs}` : ''}`,
      { method: 'GET' }
    );
    if (!response.data) {
      throw new Error('Projects response was empty.');
    }
    return response.data;
  },

  async getById(projectId: string): Promise<Project> {
    const response = await apiRequest<Project>(`/api/v1/projects/${projectId}`, {
      method: 'GET',
    });
    if (!response.data) {
      throw new Error('Project details were not returned.');
    }
    return response.data;
  },

  async create(payload: ProjectPayload): Promise<Project> {
    const response = await apiRequest<Project>('/api/v1/projects', {
      method: 'POST',
      body: payload,
    });
    if (!response.data) {
      throw new Error('Created project payload was empty.');
    }
    return response.data;
  },

  async update(projectId: string, payload: ProjectPayload): Promise<Project> {
    const response = await apiRequest<Project>(`/api/v1/projects/${projectId}`, {
      method: 'PUT',
      body: payload,
    });
    if (!response.data) {
      throw new Error('Updated project payload was empty.');
    }
    return response.data;
  },

  async delete(projectId: string): Promise<void> {
    await apiRequest<null>(`/api/v1/projects/${projectId}`, {
      method: 'DELETE',
    });
  },

  async duplicate(projectId: string): Promise<Project> {
    const response = await apiRequest<Project>(
      `/api/v1/projects/${projectId}/duplicate`,
      { method: 'POST' }
    );
    if (!response.data) {
      throw new Error('Duplicated project payload was empty.');
    }
    return response.data;
  },

  async toggleArchive(
    projectId: string,
    archived?: boolean
  ): Promise<Project> {
    const response = await apiRequest<Project>(
      `/api/v1/projects/${projectId}/archive`,
      {
        method: 'PATCH',
        body: archived !== undefined ? { archived } : undefined,
      }
    );
    if (!response.data) {
      throw new Error('Archived project payload was empty.');
    }
    return response.data;
  },

  async revealDbUri(
    projectId: string,
    currentPassword: string
  ): Promise<DbUriRevealData> {
    const response = await apiRequest<DbUriRevealData>(
      `/api/v1/projects/${projectId}/reveal-db-uri`,
      {
        method: 'POST',
        body: { current_password: currentPassword },
      }
    );
    if (!response.data) {
      throw new Error('Database URI reveal response was empty.');
    }
    return response.data;
  },

  async getAuditLogs(projectId: string): Promise<ProjectAuditLog[]> {
    const response = await apiRequest<ProjectAuditLog[]>(
      `/api/v1/projects/${projectId}/audit-logs`,
      { method: 'GET' }
    );
    return response.data ?? [];
  },
};
