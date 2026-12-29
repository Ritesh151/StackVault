import type { User } from '@/types/auth';

export interface ModuleStatusItem {
  key: string;
  name: string;
  route: string;
  status: 'active' | 'coming_soon';
  description: string;
}

export interface AccountSummary {
  role: string;
  account_status: 'Active' | 'Inactive';
  active_sessions: number;
  registered_users: number | null;
  member_since: string;
}

export interface DashboardOverview {
  user: User;
  server_time: string;
  system_status: 'operational' | 'degraded';
  database_connected: boolean;
  modules: ModuleStatusItem[];
  account: AccountSummary;
  recent_activity: Array<Record<string, unknown>>;
}
