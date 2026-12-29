export type ProjectStatus =
  | 'Planning'
  | 'In Development'
  | 'Active'
  | 'On Hold'
  | 'Completed'
  | 'Archived';

export type HostingProvider =
  | 'DigitalOcean'
  | 'AWS'
  | 'Azure'
  | 'Google Cloud'
  | 'Vercel'
  | 'Netlify'
  | 'Hostinger'
  | 'Custom';

export type ProjectSort = 'newest' | 'oldest' | 'alphabetical';

export interface TechnologyStack {
  frontend: string[];
  backend: string[];
  database: string[];
  additional: string[];
}

export interface ServerConfig {
  id: string;
  provider: HostingProvider;
  custom_provider: string | null;
  server_name: string;
  ip_address: string | null;
  hostname: string | null;
  operating_system: string | null;
  region: string | null;
  ssh_port: number | null;
  deployment_method: string | null;
  dashboard_url: string | null;
  notes: string;
}

export interface ApplicationUrlsPublic {
  frontend_production_url: string | null;
  frontend_development_url: string | null;
  frontend_staging_url: string | null;
  frontend_repository_url: string | null;
  backend_production_url: string | null;
  backend_development_url: string | null;
  backend_staging_url: string | null;
  backend_api_docs_url: string | null;
  backend_repository_url: string | null;
  database_provider: string | null;
  database_name: string | null;
  database_host: string | null;
  has_mongodb_uri: boolean;
  mongodb_uri_masked: string | null;
  database_dashboard_url: string | null;
  github_repository_url: string | null;
  live_application_url: string | null;
  domain_name: string | null;
  domain_registrar_url: string | null;
  cicd_dashboard_url: string | null;
}

export interface ApplicationUrlsPayload {
  frontend_production_url?: string | null;
  frontend_development_url?: string | null;
  frontend_staging_url?: string | null;
  frontend_repository_url?: string | null;
  backend_production_url?: string | null;
  backend_development_url?: string | null;
  backend_staging_url?: string | null;
  backend_api_docs_url?: string | null;
  backend_repository_url?: string | null;
  database_provider?: string | null;
  database_name?: string | null;
  database_host?: string | null;
  mongodb_uri?: string | null;
  clear_mongodb_uri?: boolean;
  database_dashboard_url?: string | null;
  github_repository_url?: string | null;
  live_application_url?: string | null;
  domain_name?: string | null;
  domain_registrar_url?: string | null;
  cicd_dashboard_url?: string | null;
}

export interface TechnicalNotes {
  installation_commands: string;
  deployment_instructions: string;
  environment_notes: string;
  server_configuration_notes: string;
  api_documentation_notes: string;
  troubleshooting_notes: string;
  additional_notes: string;
}

export interface Project {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url: string | null;
  category: string;
  status: ProjectStatus;
  start_date: string | null;
  end_date: string | null;
  tags: string[];
  technologies: TechnologyStack;
  servers: ServerConfig[];
  application_urls: ApplicationUrlsPublic;
  technical_notes: TechnicalNotes;
  credential_count: number;
  created_by: string;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
}

export interface ProjectPayload {
  name: string;
  slug?: string | null;
  description: string;
  image_url?: string | null;
  remove_image?: boolean;
  category: string;
  status: ProjectStatus;
  start_date?: string | null;
  end_date?: string | null;
  tags: string[];
  technologies: TechnologyStack;
  servers: ServerConfig[];
  application_urls: ApplicationUrlsPayload;
  technical_notes: TechnicalNotes;
}

export interface ProjectStats {
  total_projects: number;
  active_projects: number;
  archived_projects: number;
}

export interface ProjectFilterOptions {
  frontend: string[];
  backend: string[];
  database: string[];
}

export interface ProjectListData {
  items: Project[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
  stats: ProjectStats;
  available_filters: ProjectFilterOptions;
}

export interface ProjectListQuery {
  search?: string;
  status?: ProjectStatus | '';
  frontend_tech?: string;
  backend_tech?: string;
  database_tech?: string;
  sort?: ProjectSort;
  page?: number;
  page_size?: number;
}

export interface DbUriRevealData {
  project_id: string;
  mongodb_uri: string | null;
  revealed_at: string;
}

export interface ProjectAuditLog {
  id: string;
  project_id: string;
  credential_id: string | null;
  action: string;
  performed_by: string;
  performed_by_email: string;
  metadata: Record<string, string>;
  timestamp: string;
}
