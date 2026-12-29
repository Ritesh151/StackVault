import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ProjectDetails } from '@/components/projects/ProjectDetails';
import { ProjectForm } from '@/components/projects/ProjectForm';
import { ProjectManagementDashboard } from '@/components/projects/ProjectManagementDashboard';
import { ToastProvider } from '@/components/ui/ToastProvider';
import { credentialService } from '@/services/credential.service';
import { projectService } from '@/services/project.service';
import type { Credential } from '@/types/credential';
import type { Project, ProjectListData } from '@/types/project';

const mockPush = vi.fn();
const mockReplace = vi.fn();
const mockRefresh = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    refresh: mockRefresh,
  }),
  usePathname: () => '/project-management',
}));

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const sampleProject: Project = {
  id: 'proj-1',
  name: 'Acme Analytics',
  slug: 'acme-analytics',
  description: 'SaaS analytics dashboard and API',
  image_url: null,
  category: 'SaaS Platform',
  status: 'Active',
  start_date: '2026-01-10',
  end_date: null,
  tags: ['analytics', 'saas'],
  technologies: {
    frontend: ['Next.js', 'TypeScript'],
    backend: ['FastAPI'],
    database: ['MongoDB'],
    additional: ['Docker'],
  },
  servers: [
    {
      id: 'srv-1',
      provider: 'DigitalOcean',
      custom_provider: null,
      server_name: 'prod-app-01',
      ip_address: '192.0.2.15',
      hostname: 'api.acme.example.com',
      operating_system: 'Ubuntu 24.04 LTS',
      region: 'nyc3',
      ssh_port: 22,
      deployment_method: 'Docker Compose',
      dashboard_url: 'https://cloud.digitalocean.com',
      notes: 'Primary production node',
    },
  ],
  application_urls: {
    frontend_production_url: 'https://app.acme.example.com',
    frontend_development_url: null,
    frontend_staging_url: null,
    frontend_repository_url: null,
    backend_production_url: 'https://api.acme.example.com',
    backend_development_url: null,
    backend_staging_url: null,
    backend_api_docs_url: 'https://api.acme.example.com/docs',
    backend_repository_url: null,
    database_provider: 'MongoDB Atlas',
    database_name: 'acme_prod',
    database_host: 'cluster0.example.net',
    has_mongodb_uri: true,
    mongodb_uri_masked: 'mongodb+srv://••••:••••@cluster0.example.net/acme_prod',
    database_dashboard_url: null,
    github_repository_url: 'https://github.com/acme/analytics',
    live_application_url: 'https://acme.example.com',
    domain_name: 'acme.example.com',
    domain_registrar_url: null,
    cicd_dashboard_url: null,
  },
  technical_notes: {
    installation_commands: 'npm install && pip install -r requirements.txt',
    deployment_instructions: 'docker compose up -d',
    environment_notes: '',
    server_configuration_notes: '',
    api_documentation_notes: '',
    troubleshooting_notes: '',
    additional_notes: '',
  },
  credential_count: 1,
  created_by: 'user-1',
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-29T10:00:00Z',
  archived_at: null,
};

const sampleListResponse: ProjectListData = {
  items: [sampleProject],
  total: 1,
  page: 1,
  page_size: 9,
  total_pages: 1,
  stats: {
    total_projects: 1,
    active_projects: 1,
    archived_projects: 0,
  },
  available_filters: {
    frontend: ['Next.js', 'TypeScript'],
    backend: ['FastAPI'],
    database: ['MongoDB'],
  },
};

const sampleCredential: Credential = {
  id: 'cred-1',
  project_id: 'proj-1',
  title: 'Admin Portal Login',
  platform: 'Acme Admin',
  login_url: 'https://app.acme.example.com/login',
  username: 'admin',
  email: 'ops@acme.example.com',
  category: 'Admin Panel',
  description: 'Primary admin access',
  has_password: true,
  password_masked: '••••••••••••',
  has_secret: true,
  secret_masked: '••••••••••••',
  created_at: '2026-12-10T10:00:00Z',
  updated_at: '2026-12-29T10:00:00Z',
};

describe('Project Management Dashboard, Form, and Credential Vault UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders Project Management dashboard with filters, card actions, and delete confirmation', async () => {
    const listSpy = vi
      .spyOn(projectService, 'list')
      .mockResolvedValue(sampleListResponse);
    const deleteSpy = vi
      .spyOn(projectService, 'delete')
      .mockResolvedValue(undefined);

    render(
      <ToastProvider>
        <ProjectManagementDashboard />
      </ToastProvider>
    );

    expect(await screen.findByText('Acme Analytics')).toBeTruthy();
    expect(screen.queryByText('Total Projects')).toBeNull();
    expect(screen.queryByText('Active Projects')).toBeNull();
    expect(screen.queryByText('Archived Projects')).toBeNull();
    expect(
      screen.getByRole('link', { name: /frontend url/i }).getAttribute('href')
    ).toBe('https://app.acme.example.com');
    expect(
      screen.getByRole('link', { name: /backend url/i }).getAttribute('href')
    ).toBe('https://api.acme.example.com');
    expect(screen.getByRole('link', { name: /add new project/i })).toBeTruthy();
    expect(listSpy).toHaveBeenCalled();

    // Open card three-dot menu and verify portaled actions before triggering Delete
    fireEvent.click(
      screen.getByRole('button', { name: /project actions for acme analytics/i })
    );
    const actionsMenu = screen.getByRole('menu', {
      name: /actions for acme analytics/i,
    });
    expect(actionsMenu.parentElement).toBe(document.body);
    expect(screen.getByRole('menuitem', { name: /view details/i })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: /edit project/i })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: /duplicate project/i })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: /archive project/i })).toBeTruthy();
    fireEvent.click(screen.getByRole('menuitem', { name: /delete project/i }));

    expect(
      await screen.findByRole('heading', { name: 'Delete Project Permanently' })
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Delete Project' }));

    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith('proj-1');
    });
  });

  it('gates Section A before advancing and creates a project step-by-step with slug, tech, server, and staged credential', async () => {
    const createProjSpy = vi
      .spyOn(projectService, 'create')
      .mockResolvedValueOnce(sampleProject);
    const createCredSpy = vi
      .spyOn(credentialService, 'create')
      .mockResolvedValue(sampleCredential);

    render(
      <ToastProvider>
        <ProjectForm mode="create" />
      </ToastProvider>
    );

    // Clicking Continue without Project Name stays on Section A with validation message
    fireEvent.click(
      screen.getByRole('button', { name: /continue to section b/i })
    );
    expect(
      (
        await screen.findAllByText(
          'Project Name must be at least 2 characters.'
        )
      ).length
    ).toBeGreaterThan(0);
    expect(screen.getByPlaceholderText('e.g. Acme Analytics Platform')).toBeTruthy();

    // Fill Section A (Name + auto-generated Slug) and advance to Section B
    const nameInput = screen.getByPlaceholderText('e.g. Acme Analytics Platform');
    fireEvent.change(nameInput, { target: { value: 'Billing Service API' } });

    const slugInput = screen.getByPlaceholderText(
      'acme-analytics-platform'
    ) as HTMLInputElement;
    expect(slugInput.value).toBe('billing-service-api');

    fireEvent.click(
      screen.getByRole('button', { name: /continue to section b/i })
    );

    // Section B: Select technologies -> continue to Section C
    expect(await screen.findByRole('button', { name: 'Next.js' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Next.js' }));
    fireEvent.click(screen.getByRole('button', { name: 'FastAPI' }));
    fireEvent.click(screen.getByRole('button', { name: 'MongoDB' }));
    fireEvent.click(
      screen.getByRole('button', { name: /continue to section c/i })
    );

    // Section C: Add server configuration (custom Hosting Provider + SSH IP + SSH Password) -> continue to Section D
    fireEvent.click(
      await screen.findByRole('button', { name: /add server configuration/i })
    );
    fireEvent.change(
      screen.getByPlaceholderText('e.g. CloudOnFire, Contabo, AWS'),
      { target: { value: 'CloudOnFire' } }
    );
    fireEvent.change(screen.getByPlaceholderText('e.g. 185.67.20.92'), {
      target: { value: '185.67.20.92' },
    });
    fireEvent.change(screen.getByPlaceholderText('Enter SSH password'), {
      target: { value: 'ServerSshPass!99' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /continue to section d/i })
    );

    // Section D: URLs (supports IP:port shorthand cleanly) -> continue to Section E
    const frontendUrlInput = await screen.findByPlaceholderText(
      /185\.67\.20\.92:3000/i
    );
    fireEvent.change(frontendUrlInput, {
      target: { value: '185.67.20.92:3000' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /continue to section e/i })
    );

    // Section E: Stage a manual vault credential (Title + Username + Password without requiring Platform) -> continue to Section F
    fireEvent.click(
      await screen.findByRole('button', { name: /add credential/i })
    );
    fireEvent.change(screen.getByPlaceholderText('e.g. Production Admin Login'), {
      target: { value: 'Billing Root Admin' },
    });
    fireEvent.change(screen.getByPlaceholderText('e.g. deploy_admin'), {
      target: { value: 'ritesh_root' },
    });
    fireEvent.change(screen.getByPlaceholderText('Enter password'), {
      target: { value: 'SecretBillingPass!1' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Credential' }));

    expect(await screen.findByText('Billing Root Admin')).toBeTruthy();
    expect(screen.getByText('ritesh_root')).toBeTruthy();

    fireEvent.click(
      screen.getByRole('button', { name: /continue to section f/i })
    );

    // Section F (Optional Documentation): add optional note and click Create Project
    const docsTextarea = await screen.findByPlaceholderText(
      /write project documentation/i
    );
    fireEvent.change(docsTextarea, {
      target: { value: 'Service runs behind Nginx with Docker Compose.' },
    });
    const createButtons = screen.getAllByRole('button', {
      name: /create project/i,
    });
    fireEvent.click(createButtons[createButtons.length - 1]);

    await waitFor(() => {
      expect(createProjSpy).toHaveBeenCalledTimes(1);
      expect(createCredSpy).toHaveBeenCalledTimes(2);
      expect(createCredSpy).toHaveBeenCalledWith(
        'proj-1',
        expect.objectContaining({
          platform: 'CloudOnFire',
          username: '185.67.20.92',
          password: 'ServerSshPass!99',
          category: 'Server Login',
        })
      );
      expect(mockPush).toHaveBeenCalledWith('/project-management/proj-1');
    });
  });

  it('reveals masked credential only after password re-authentication in ProjectDetails', async () => {
    vi.spyOn(projectService, 'getById').mockResolvedValue(sampleProject);
    vi.spyOn(credentialService, 'list').mockResolvedValue([sampleCredential]);
    vi.spyOn(projectService, 'getAuditLogs').mockResolvedValue([
      {
        id: 'log-1',
        project_id: 'proj-1',
        credential_id: 'cred-1',
        action: 'credential.created',
        performed_by: 'user-1',
        performed_by_email: 'admin@example.com',
        metadata: { title: 'Admin Portal Login' },
        timestamp: '2026-12-29T10:00:00Z',
      },
    ]);

    const revealSpy = vi
      .spyOn(credentialService, 'reveal')
      .mockResolvedValueOnce({
        id: 'cred-1',
        project_id: 'proj-1',
        title: 'Admin Portal Login',
        password: 'DecryptedVaultPassword!77',
        secret: 'sk_live_decrypted_99',
        revealed_at: '2026-12-29T12:00:00Z',
      });

    render(
      <ToastProvider>
        <ProjectDetails projectId="proj-1" />
      </ToastProvider>
    );

    expect(await screen.findByText('Acme Analytics')).toBeTruthy();
    expect(screen.getByText('Admin Portal Login')).toBeTruthy();
    expect(
      screen.queryByText('DecryptedVaultPassword!77')
    ).toBeNull();

    // Click Reveal button on CredentialCard -> opens re-auth modal
    fireEvent.click(screen.getByRole('button', { name: 'Reveal' }));
    expect(
      await screen.findByRole('heading', { name: 'Re-authentication Required' })
    ).toBeTruthy();

    fireEvent.change(screen.getByPlaceholderText('Enter your login password'), {
      target: { value: 'AdminPass123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /verify & reveal/i }));

    expect(await screen.findByText('DecryptedVaultPassword!77')).toBeTruthy();
    expect(screen.getByText('sk_live_decrypted_99')).toBeTruthy();
    expect(revealSpy).toHaveBeenCalledWith('proj-1', 'cred-1', 'AdminPass123!');

    // Hide secret immediately clears displayed plaintext
    fireEvent.click(screen.getByRole('button', { name: 'Hide' }));
    expect(screen.queryByText('DecryptedVaultPassword!77')).toBeNull();
  });
});
