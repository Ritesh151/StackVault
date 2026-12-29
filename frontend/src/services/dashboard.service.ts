import { apiRequest } from '@/lib/api-client';
import type { DashboardOverview } from '@/types/dashboard';

export const dashboardService = {
  async getOverview(): Promise<DashboardOverview> {
    const response = await apiRequest<DashboardOverview>(
      '/api/v1/dashboard/overview',
      {
        method: 'GET',
      }
    );
    if (!response.data) {
      throw new Error('Dashboard overview payload was empty.');
    }
    return response.data;
  },
};
