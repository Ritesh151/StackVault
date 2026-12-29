export type CredentialCategory =
  | 'Application Login'
  | 'Admin Panel'
  | 'Database Login'
  | 'Server Login'
  | 'Hosting Account'
  | 'GitHub Account'
  | 'API Credentials'
  | 'Other';

export interface Credential {
  id: string;
  project_id: string;
  title: string;
  platform: string;
  login_url: string | null;
  username: string | null;
  email: string | null;
  category: CredentialCategory;
  description: string;
  has_password: boolean;
  password_masked: string | null;
  has_secret: boolean;
  secret_masked: string | null;
  created_at: string;
  updated_at: string;
}

export interface CredentialPayload {
  title: string;
  platform: string;
  login_url?: string | null;
  username?: string | null;
  email?: string | null;
  password?: string | null;
  secret?: string | null;
  clear_password?: boolean;
  clear_secret?: boolean;
  category: CredentialCategory;
  description: string;
}

export interface CredentialRevealData {
  id: string;
  project_id: string;
  title: string;
  password: string | null;
  secret: string | null;
  revealed_at: string;
}
