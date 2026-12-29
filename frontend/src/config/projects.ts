import type {
  ApplicationUrlsPayload,
  ApplicationUrlsPublic,
  TechnicalNotes,
} from '@/types/project';

export const PROJECT_STATUS_OPTIONS = [
  'Planning',
  'In Development',
  'Active',
  'On Hold',
  'Completed',
  'Archived',
] as const;

export const HOSTING_PROVIDER_OPTIONS = [
  'DigitalOcean',
  'AWS',
  'Azure',
  'Google Cloud',
  'Vercel',
  'Netlify',
  'Hostinger',
  'Custom',
] as const;

export const TECHNOLOGY_PRESETS = {
  frontend: [
    'Next.js',
    'React.js',
    'Vue.js',
    'Angular',
    'HTML/CSS/JavaScript',
    'Flutter',
  ],
  backend: [
    'Python',
    'FastAPI',
    'Django',
    'Node.js',
    'Express.js',
    'Laravel',
    'PHP',
  ],
  database: [
    'MongoDB',
    'PostgreSQL',
    'MySQL',
    'Redis',
    'Firebase',
    'SQLite',
  ],
  additional: [
    'TypeScript',
    'JavaScript',
    'Python',
    'Tailwind CSS',
    'Docker',
    'Kubernetes',
    'Redis',
  ],
} as const;

export const CREDENTIAL_CATEGORY_OPTIONS = [
  'Application Login',
  'Admin Panel',
  'Database Login',
  'Server Login',
  'Hosting Account',
  'GitHub Account',
  'API Credentials',
  'Other',
] as const;

export const PROJECT_CATEGORY_PRESETS = [
  'Web Application',
  'SaaS Platform',
  'API & Microservice',
  'Mobile Application',
  'Internal Tool',
  'E-Commerce',
  'Developer Tool',
  'Other',
] as const;

export const TECHNICAL_NOTE_TABS: ReadonlyArray<{
  key: keyof TechnicalNotes;
  shortLabel: string;
  label: string;
  placeholder: string;
}> = [
  {
    key: 'additional_notes',
    shortLabel: 'Documentation',
    label: 'Project Documentation (Optional)',
    placeholder:
      'Write project documentation, overview, README notes, or usage details (optional)...',
  },
  {
    key: 'installation_commands',
    shortLabel: 'Install',
    label: 'Installation Commands',
    placeholder: 'e.g. npm install && pip install -r requirements.txt',
  },
  {
    key: 'deployment_instructions',
    shortLabel: 'Deploy',
    label: 'Deployment Instructions',
    placeholder: 'Deployment workflow, Docker/PM2 commands, release steps...',
  },
  {
    key: 'environment_notes',
    shortLabel: 'Env',
    label: 'Environment Configuration Notes',
    placeholder: 'Required .env variables, ports, config checklist...',
  },
  {
    key: 'server_configuration_notes',
    shortLabel: 'Server',
    label: 'Server Configuration Notes',
    placeholder: 'Nginx reverse proxy rules, SSL setup, firewall ports...',
  },
  {
    key: 'api_documentation_notes',
    shortLabel: 'API Docs',
    label: 'API Documentation Notes',
    placeholder: 'Key API endpoints, auth headers, webhook payload notes...',
  },
  {
    key: 'troubleshooting_notes',
    shortLabel: 'Debug',
    label: 'Troubleshooting Information',
    placeholder: 'Common issues, log paths, restart commands...',
  },
];

export function toApplicationUrlsPayload(
  urls: ApplicationUrlsPublic
): ApplicationUrlsPayload {
  return {
    frontend_production_url: urls.frontend_production_url,
    frontend_development_url: urls.frontend_development_url,
    frontend_staging_url: urls.frontend_staging_url,
    frontend_repository_url: urls.frontend_repository_url,
    backend_production_url: urls.backend_production_url,
    backend_development_url: urls.backend_development_url,
    backend_staging_url: urls.backend_staging_url,
    backend_api_docs_url: urls.backend_api_docs_url,
    backend_repository_url: urls.backend_repository_url,
    database_provider: urls.database_provider,
    database_name: urls.database_name,
    database_host: urls.database_host,
    mongodb_uri: null,
    clear_mongodb_uri: false,
    database_dashboard_url: urls.database_dashboard_url,
    github_repository_url: urls.github_repository_url,
    live_application_url: urls.live_application_url,
    domain_name: urls.domain_name,
    domain_registrar_url: urls.domain_registrar_url,
    cicd_dashboard_url: urls.cicd_dashboard_url,
  };
}
