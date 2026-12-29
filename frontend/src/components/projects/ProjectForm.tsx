'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  FolderKanban,
  Globe,
  KeyRound,
  Layers,
  Lock,
  Plus,
  Save,
  Server,
  Trash2,
  X,
} from 'lucide-react';
import { ApplicationUrlForm } from '@/components/projects/ApplicationUrlForm';
import { CredentialCard } from '@/components/projects/CredentialCard';
import { CredentialForm } from '@/components/projects/CredentialForm';
import { CredentialRevealDialog } from '@/components/projects/CredentialRevealDialog';
import { ProjectDocumentationEditor } from '@/components/projects/ProjectDocumentationEditor';
import { ProjectImageUploader } from '@/components/projects/ProjectImageUploader';
import { ServerConfigurationForm } from '@/components/projects/ServerConfigurationForm';
import { TechnologySelector } from '@/components/projects/TechnologySelector';
import { ConfirmationDialog } from '@/components/shared/ConfirmationDialog';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/ToastProvider';
import {
  PROJECT_STATUS_OPTIONS,
  toApplicationUrlsPayload,
} from '@/config/projects';
import { cn, isSafeHttpUrl, normalizeHttpUrlInput } from '@/lib/utils';
import { credentialService } from '@/services/credential.service';
import { projectService } from '@/services/project.service';
import { ApiRequestError } from '@/types/api';
import type {
  Credential,
  CredentialPayload,
  CredentialRevealData,
} from '@/types/credential';
import type {
  ApplicationUrlsPayload,
  Project,
  ProjectPayload,
  ProjectStatus,
  ServerConfig,
  TechnicalNotes,
  TechnologyStack,
} from '@/types/project';

interface ProjectFormProps {
  mode: 'create' | 'edit';
  initialProject?: Project;
}

interface StagedCredential extends CredentialPayload {
  localId: string;
}

interface StepDefinition {
  id: string;
  code: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  icon: typeof FolderKanban;
}

const FORM_STEPS: readonly StepDefinition[] = [
  {
    id: 'basic',
    code: 'A',
    shortLabel: 'Basic Info',
    title: 'Section A — Basic Information',
    subtitle: 'Core identity, lifecycle status, tags, and thumbnail',
    icon: FolderKanban,
  },
  {
    id: 'tech',
    code: 'B',
    shortLabel: 'Tech Stack',
    title: 'Section B — Technology Stack',
    subtitle: 'Select preset technologies or add custom frameworks and tools',
    icon: Layers,
  },
  {
    id: 'servers',
    code: 'C',
    shortLabel: 'Servers',
    title: 'Section C — Server & SSH Credentials',
    subtitle: 'Enter Hosting Provider, SSH IP, and encrypted SSH login password',
    icon: Server,
  },
  {
    id: 'urls',
    code: 'D',
    shortLabel: 'URLs',
    title: 'Section D — Application URLs',
    subtitle: 'Add Frontend, Backend, Database, Repository URLs, and optional DB URI',
    icon: Globe,
  },
  {
    id: 'vault',
    code: 'E',
    shortLabel: 'Credentials',
    title: 'Section E — Login Information & Credential Vault',
    subtitle: 'AES-256-GCM encrypted credentials associated with this project',
    icon: KeyRound,
  },
  {
    id: 'notes',
    code: 'F',
    shortLabel: 'Documentation',
    title: 'Section F — Project Documentation (Optional)',
    subtitle: 'Optionally add project documentation, setup commands, or deployment notes',
    icon: FileText,
  },
] as const;

const URL_FIELDS_TO_VALIDATE: ReadonlyArray<[keyof ApplicationUrlsPayload, string]> = [
  ['frontend_production_url', 'Frontend Production URL'],
  ['frontend_development_url', 'Frontend Development URL'],
  ['frontend_staging_url', 'Frontend Staging URL'],
  ['frontend_repository_url', 'Frontend Repository URL'],
  ['backend_production_url', 'Backend Production URL'],
  ['backend_development_url', 'Backend Development URL'],
  ['backend_staging_url', 'Backend Staging URL'],
  ['backend_api_docs_url', 'Backend API Documentation URL'],
  ['backend_repository_url', 'Backend Repository URL'],
  ['database_dashboard_url', 'Database Dashboard URL'],
  ['github_repository_url', 'GitHub Repository URL'],
  ['live_application_url', 'Live Application URL'],
  ['domain_registrar_url', 'Domain Registrar URL'],
  ['cicd_dashboard_url', 'CI/CD Dashboard URL'],
];

function slugifyName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const EMPTY_NOTES: TechnicalNotes = {
  installation_commands: '',
  deployment_instructions: '',
  environment_notes: '',
  server_configuration_notes: '',
  api_documentation_notes: '',
  troubleshooting_notes: '',
  additional_notes: '',
};

const EMPTY_STACK: TechnologyStack = {
  frontend: [],
  backend: [],
  database: [],
  additional: [],
};

const SELECT_CLASSES =
  'h-10.5 w-full rounded-xl border border-hairline bg-surface px-3 text-sm text-ink transition-all duration-150 hover:border-hairline-strong focus:border-accent focus:outline-none focus:ring-3 focus:ring-accent/15';

export function ProjectForm({ mode, initialProject }: ProjectFormProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const isEdit = mode === 'edit' && Boolean(initialProject);

  // Guided Flow State
  const [currentStep, setCurrentStep] = useState(0);
  const [highestUnlockedStep, setHighestUnlockedStep] = useState(
    isEdit ? FORM_STEPS.length - 1 : 0
  );
  const [sectionAErrors, setSectionAErrors] = useState<{
    name?: string;
    slug?: string;
  }>({});

  // Section A: Basic Info
  const [name, setName] = useState(initialProject?.name ?? '');
  const [slug, setSlug] = useState(initialProject?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(Boolean(initialProject));
  const [status, setStatus] = useState<ProjectStatus>(
    initialProject?.status ?? 'Planning'
  );
  const [tags, setTags] = useState<string[]>(initialProject?.tags ?? []);
  const [tagInput, setTagInput] = useState('');

  // Image Upload State
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(
    initialProject?.image_url ?? null
  );
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);

  // Section B: Technologies
  const [technologies, setTechnologies] = useState<TechnologyStack>(
    initialProject?.technologies ?? EMPTY_STACK
  );

  // Section C: Servers & transient SSH vault passwords (encrypted in project_credentials on save)
  const [servers, setServers] = useState<ServerConfig[]>(
    initialProject?.servers ?? []
  );
  const [sshPasswords, setSshPasswords] = useState<Record<string, string>>({});

  // Section D: URLs
  const [applicationUrls, setApplicationUrls] =
    useState<ApplicationUrlsPayload>(() =>
      initialProject ? toApplicationUrlsPayload(initialProject.application_urls) : {}
    );

  // Section F: Technical Notes
  const [technicalNotes, setTechnicalNotes] = useState<TechnicalNotes>(
    initialProject?.technical_notes ?? EMPTY_NOTES
  );

  // Section E: Credentials (staged in create mode; live in edit mode)
  const [stagedCredentials, setStagedCredentials] = useState<StagedCredential[]>([]);
  const [liveCredentials, setLiveCredentials] = useState<Credential[]>([]);
  const [revealedMap, setRevealedMap] = useState<Record<string, CredentialRevealData>>({});
  const [isCredModalOpen, setIsCredModalOpen] = useState(false);
  const [editingCredential, setEditingCredential] = useState<Credential | null>(null);
  const [revealTarget, setRevealTarget] = useState<{
    credential: Credential;
    copyField?: 'password' | 'secret';
  } | null>(null);
  const [deleteCredTarget, setDeleteCredTarget] = useState<Credential | null>(null);
  const [isDeletingCred, setIsDeletingCred] = useState(false);

  // Form Submission
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLockRef = useRef(false);

  useEffect(() => {
    if (!isEdit || !initialProject) return;
    let active = true;
    credentialService
      .list(initialProject.id)
      .then((creds) => {
        if (active) setLiveCredentials(creds);
      })
      .catch(() => {
        // Non-blocking; ProjectDetails handles retry if needed
      });
    return () => {
      active = false;
    };
  }, [isEdit, initialProject]);

  function handleNameChange(nextName: string) {
    setName(nextName);
    if (!slugTouched) {
      setSlug(slugifyName(nextName));
    }
    if (sectionAErrors.name && nextName.trim().length >= 2) {
      setSectionAErrors((prev) => ({ ...prev, name: undefined }));
      setFormError(null);
    }
  }

  function addTag() {
    const cleaned = tagInput.trim();
    if (!cleaned) return;
    if (!tags.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
      setTags([...tags, cleaned]);
    }
    setTagInput('');
  }

  function validateStep(stepIndex: number): string | null {
    if (stepIndex === 0) {
      const nextErrors: { name?: string; slug?: string } = {};
      if (name.trim().length < 2) {
        nextErrors.name = 'Project Name must be at least 2 characters.';
      }
      const trimmedSlug = slug.trim();
      if (trimmedSlug && !SLUG_REGEX.test(trimmedSlug)) {
        nextErrors.slug =
          'Slug must use lowercase letters, numbers, and single hyphens only.';
      }
      setSectionAErrors(nextErrors);
      if (nextErrors.name || nextErrors.slug) {
        return (
          nextErrors.name ??
          nextErrors.slug ??
          'Please complete Section A required fields.'
        );
      }
      return null;
    }

    if (stepIndex === 2) {
      for (const srv of servers) {
        const providerLabel =
          srv.provider === 'Custom'
            ? srv.custom_provider?.trim() ?? ''
            : srv.provider;
        const ip = srv.ip_address?.trim() ?? '';
        if (!providerLabel && !ip && !srv.server_name.trim()) {
          return 'Please enter Hosting Provider or SSH IP for each server.';
        }
        if (ip) {
          const isIpv4 =
            /^(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}$/.test(
              ip
            );
          const isIpv6 = ip.includes(':') && /^[0-9a-fA-F:]+$/.test(ip);
          if (!isIpv4 && !isIpv6) {
            return 'SSH IP must be a valid IPv4 or IPv6 address (e.g. 185.67.20.92).';
          }
        }
      }
      return null;
    }

    if (stepIndex === 3) {
      let didNormalize = false;
      const normalizedCopy: ApplicationUrlsPayload = { ...applicationUrls };
      for (const [field, label] of URL_FIELDS_TO_VALIDATE) {
        const val = normalizedCopy[field];
        if (typeof val === 'string' && val.trim()) {
          const normalized = normalizeHttpUrlInput(val);
          if (!isSafeHttpUrl(normalized)) {
            return `${label} must be a valid http:// or https:// URL.`;
          }
          try {
            const parsed = new URL(normalized);
            if (!parsed.host) {
              return `${label} must include a valid host.`;
            }
          } catch {
            return `${label} must be a valid URL.`;
          }
          if (normalized !== val) {
            (normalizedCopy as Record<string, unknown>)[field] = normalized;
            didNormalize = true;
          }
        }
      }
      if (didNormalize) {
        setApplicationUrls(normalizedCopy);
      }
      return null;
    }

    return null;
  }

  function validateAllSteps(): { message: string; stepIndex: number } | null {
    for (let idx = 0; idx < FORM_STEPS.length; idx += 1) {
      const errorMessage = validateStep(idx);
      if (errorMessage) {
        return { message: errorMessage, stepIndex: idx };
      }
    }
    return null;
  }

  function handleNextStep() {
    setFormError(null);
    const stepError = validateStep(currentStep);
    if (stepError) {
      setFormError(stepError);
      showToast({
        title: `Complete Section ${FORM_STEPS[currentStep].code} first`,
        description: stepError,
        variant: 'error',
      });
      return;
    }

    const next = Math.min(FORM_STEPS.length - 1, currentStep + 1);
    setHighestUnlockedStep((prev) => Math.max(prev, next));
    setCurrentStep(next);
  }

  function handlePrevStep() {
    setFormError(null);
    setCurrentStep((prev) => Math.max(0, prev - 1));
  }

  function handleSelectStep(targetIndex: number) {
    if (targetIndex === currentStep) return;
    setFormError(null);

    if (targetIndex < currentStep) {
      setCurrentStep(targetIndex);
      return;
    }

    // Require Section A to be filled before moving past Step 0
    if (currentStep === 0 || highestUnlockedStep === 0) {
      const secAError = validateStep(0);
      if (secAError) {
        setFormError(secAError);
        showToast({
          title: 'Complete Section A first',
          description: 'Enter a valid Project Name in Section A before continuing.',
          variant: 'info',
        });
        return;
      }
    }

    // In create mode, validate intermediate steps if jumping forward beyond unlocked
    if (!isEdit && targetIndex > highestUnlockedStep + 1) {
      showToast({
        title: 'Follow step sequence',
        description: `Complete Section ${FORM_STEPS[highestUnlockedStep].code} before jumping ahead.`,
        variant: 'info',
      });
      return;
    }

    const currentError = validateStep(currentStep);
    if (currentError) {
      setFormError(currentError);
      showToast({
        title: `Review Section ${FORM_STEPS[currentStep].code}`,
        description: currentError,
        variant: 'error',
      });
      return;
    }

    setHighestUnlockedStep((prev) => Math.max(prev, targetIndex));
    setCurrentStep(targetIndex);
  }

  async function handleSaveCredentialFromModal(payload: CredentialPayload) {
    if (!isEdit) {
      setStagedCredentials((prev) => [
        ...prev,
        {
          ...payload,
          localId:
            typeof crypto !== 'undefined' && crypto.randomUUID
              ? crypto.randomUUID()
              : `${Date.now()}`,
        },
      ]);
      setIsCredModalOpen(false);
      showToast({
        title: 'Credential staged',
        description: 'It will be encrypted and saved when you create the project.',
        variant: 'info',
      });
      return;
    }

    if (!initialProject) return;
    if (editingCredential) {
      const updated = await credentialService.update(
        initialProject.id,
        editingCredential.id,
        payload
      );
      setLiveCredentials((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      showToast({ title: 'Credential updated', variant: 'success' });
    } else {
      const created = await credentialService.create(initialProject.id, payload);
      setLiveCredentials((prev) => [created, ...prev]);
      showToast({ title: 'Credential saved securely', variant: 'success' });
    }
    setEditingCredential(null);
    setIsCredModalOpen(false);
  }

  async function handleConfirmReveal(currentPassword: string) {
    if (!initialProject || !revealTarget) return;
    const revealed = await credentialService.reveal(
      initialProject.id,
      revealTarget.credential.id,
      currentPassword
    );
    setRevealedMap((prev) => ({ ...prev, [revealed.id]: revealed }));

    if (revealTarget.copyField) {
      const text =
        revealTarget.copyField === 'password'
          ? revealed.password
          : revealed.secret;
      if (text && navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        showToast({
          title:
            revealTarget.copyField === 'password'
              ? 'Password copied'
              : 'Secret copied',
          variant: 'success',
        });
      }
    }
    setRevealTarget(null);
  }

  async function handleConfirmDeleteCredential() {
    if (!initialProject || !deleteCredTarget) return;
    setIsDeletingCred(true);
    try {
      await credentialService.delete(initialProject.id, deleteCredTarget.id);
      setLiveCredentials((prev) =>
        prev.filter((item) => item.id !== deleteCredTarget.id)
      );
      showToast({ title: 'Credential deleted', variant: 'info' });
      setDeleteCredTarget(null);
    } catch (err) {
      showToast({
        title: 'Delete failed',
        description:
          err instanceof Error ? err.message : 'Unable to delete credential.',
        variant: 'error',
      });
    } finally {
      setIsDeletingCred(false);
    }
  }

  async function submitProject() {
    if (submitLockRef.current || isSubmitting) return;

    setFormError(null);
    const invalid = validateAllSteps();
    if (invalid) {
      setFormError(invalid.message);
      setCurrentStep(invalid.stepIndex);
      return;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);

    try {
      let nextImageUrl: string | null = existingImageUrl;
      if (selectedImageFile) {
        nextImageUrl = await projectService.uploadImage(selectedImageFile);
      } else if (removeImage) {
        nextImageUrl = null;
      }

      const normalizedUrls: ApplicationUrlsPayload = { ...applicationUrls };
      for (const [field] of URL_FIELDS_TO_VALIDATE) {
        const val = normalizedUrls[field];
        if (typeof val === 'string' && val.trim()) {
          (normalizedUrls as Record<string, unknown>)[field] =
            normalizeHttpUrlInput(val);
        }
      }

      const sanitizedServers: ServerConfig[] = servers.map((srv) => {
        const providerLabel =
          srv.provider === 'Custom'
            ? srv.custom_provider?.trim() ?? ''
            : srv.custom_provider?.trim() || srv.provider;
        const ipClean = srv.ip_address?.trim() || null;
        return {
          ...srv,
          ip_address: ipClean,
          server_name:
            srv.server_name.trim() ||
            providerLabel ||
            ipClean ||
            'Primary Server',
        };
      });

      const payload: ProjectPayload = {
        name: name.trim(),
        slug: slug.trim() || null,
        description: initialProject?.description ?? '',
        image_url: nextImageUrl,
        remove_image: isEdit ? removeImage && !selectedImageFile : false,
        category: initialProject?.category ?? 'Web Application',
        status,
        start_date: initialProject?.start_date ?? null,
        end_date: initialProject?.end_date ?? null,
        tags,
        technologies,
        servers: sanitizedServers,
        application_urls: normalizedUrls,
        technical_notes: technicalNotes,
      };

      const syncSshCredentials = async (projectId: string) => {
        let failures = 0;
        for (const srv of sanitizedServers) {
          const sshPwd = sshPasswords[srv.id];
          if (!sshPwd || !sshPwd.trim()) continue;
          const providerLabel =
            srv.provider === 'Custom'
              ? srv.custom_provider?.trim() || ''
              : srv.custom_provider?.trim() || srv.provider;
          const titleLabel =
            providerLabel && srv.ip_address
              ? `${providerLabel} SSH (${srv.ip_address})`
              : `${providerLabel || srv.ip_address || 'Server'} SSH Login`;
          const matchingExisting = isEdit
            ? liveCredentials.find(
                (cred) =>
                  cred.category === 'Server Login' &&
                  ((srv.ip_address && cred.username === srv.ip_address) ||
                    cred.title === titleLabel)
              )
            : undefined;
          try {
            if (matchingExisting) {
              await credentialService.update(projectId, matchingExisting.id, {
                title: matchingExisting.title,
                platform: providerLabel || matchingExisting.platform,
                login_url: matchingExisting.login_url,
                username: srv.ip_address ?? matchingExisting.username,
                email: matchingExisting.email,
                password: sshPwd,
                category: 'Server Login',
                description: matchingExisting.description,
              });
            } else {
              await credentialService.create(projectId, {
                title: titleLabel,
                platform: providerLabel,
                username: srv.ip_address ?? null,
                password: sshPwd,
                category: 'Server Login',
                description: 'SSH server login credential',
              });
            }
          } catch {
            failures += 1;
          }
        }
        return failures;
      };

      if (isEdit && initialProject) {
        const updated = await projectService.update(initialProject.id, payload);
        const sshFailures = await syncSshCredentials(updated.id);
        showToast({
          title: 'Project updated',
          description:
            sshFailures > 0
              ? `${updated.name} saved, though ${sshFailures} SSH credential(s) failed.`
              : `${updated.name} changes saved.`,
          variant: sshFailures > 0 ? 'info' : 'success',
        });
        router.push(`/project-management/${updated.id}`);
        router.refresh();
      } else {
        const created = await projectService.create(payload);

        let credentialFailures = await syncSshCredentials(created.id);
        for (const cred of stagedCredentials) {
          try {
            await credentialService.create(created.id, {
              title: cred.title,
              platform: cred.platform,
              login_url: cred.login_url,
              username: cred.username,
              email: cred.email,
              password: cred.password,
              secret: cred.secret,
              category: cred.category,
              description: cred.description,
            });
          } catch {
            credentialFailures += 1;
          }
        }

        showToast({
          title: 'Project created',
          description:
            credentialFailures > 0
              ? `Project saved, though ${credentialFailures} credential(s) failed validation.`
              : `${created.name} added to your project vault.`,
          variant: credentialFailures > 0 ? 'info' : 'success',
        });
        router.push(`/project-management/${created.id}`);
        router.refresh();
      }
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setFormError(error.message);
      } else if (error instanceof Error) {
        setFormError(error.message);
      } else {
        setFormError(
          'Unable to save project. Please review your inputs and try again.'
        );
      }
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isEdit && currentStep < FORM_STEPS.length - 1) {
      handleNextStep();
      return;
    }
    void submitProject();
  }

  const activeStep = FORM_STEPS[currentStep];
  const ActiveIcon = activeStep.icon;
  const isFinalStep = currentStep === FORM_STEPS.length - 1;
  const progressPercent = Math.round(
    ((currentStep + 1) / FORM_STEPS.length) * 100
  );

  return (
    <>
      <form onSubmit={handleFormSubmit} noValidate className="space-y-3.5 pb-6">
        {/* Compact Minimal Top Bar */}
        <div className="animate-card-enter flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href={
                isEdit && initialProject
                  ? `/project-management/${initialProject.id}`
                  : '/project-management'
              }
              aria-label={isEdit ? 'Back to Project Details' : 'Back to Project Management'}
              className="group/back inline-flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl border border-hairline bg-surface/90 text-ink-secondary shadow-xs transition-all duration-150 hover:border-hairline-strong hover:text-ink"
            >
              <ArrowLeft
                className="h-4 w-4 transition-transform duration-150 group-hover/back:-translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h2 className="truncate text-lg font-bold tracking-[-0.02em] text-ink sm:text-xl">
                  {isEdit ? `Edit ${initialProject?.name}` : 'New Project'}
                </h2>
                <span className="rounded-full border border-hairline bg-surface/85 px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary tabular-nums">
                  {currentStep + 1} / {FORM_STEPS.length}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={
                isEdit && initialProject
                  ? `/project-management/${initialProject.id}`
                  : '/project-management'
              }
              className="inline-flex h-9 items-center rounded-xl border border-hairline bg-surface/90 px-3.5 text-xs font-medium text-ink-secondary shadow-xs transition-all duration-150 hover:border-hairline-strong hover:bg-surface hover:text-ink"
            >
              Cancel
            </Link>
            {isEdit || isFinalStep || highestUnlockedStep >= 1 ? (
              <Button
                type="button"
                variant="primary"
                size="sm"
                isLoading={isSubmitting}
                loadingText={isEdit ? 'Saving...' : 'Creating...'}
                leftIcon={<Save className="h-3.5 w-3.5" />}
                onClick={() => void submitProject()}
              >
                {isEdit ? 'Save Changes' : 'Create Project'}
              </Button>
            ) : null}
          </div>
        </div>

        {/* Sleek Minimal Pill Stepper */}
        <div className="animate-card-enter overflow-hidden rounded-2xl border border-hairline/90 bg-surface/80 p-1.5 backdrop-blur-md shadow-[0_2px_10px_-6px_rgba(24,34,47,0.06),inset_0_1px_0_rgba(255,255,255,0.88)]">
          <nav
            aria-label="Project setup steps"
            className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-6"
          >
            {FORM_STEPS.map((step, index) => {
              const Icon = step.icon;
              const isCurrent = index === currentStep;
              const isCompleted =
                index !== currentStep &&
                (index < currentStep || (!isEdit && index < highestUnlockedStep));
              const isLocked = !isEdit && index > highestUnlockedStep + 1;
              const needsSectionA =
                !isEdit && index > 0 && highestUnlockedStep === 0 && name.trim().length < 2;

              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => handleSelectStep(index)}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={cn(
                    'group flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-medium transition-all duration-200',
                    isCurrent
                      ? 'bg-accent text-white shadow-[0_4px_12px_-4px_rgba(30,52,75,0.45)]'
                      : isCompleted
                        ? 'bg-status-success-soft/60 text-ink hover:bg-status-success-soft'
                        : isLocked || needsSectionA
                          ? 'text-ink-muted hover:bg-canvas-secondary/60'
                          : 'text-ink-secondary hover:bg-canvas-secondary/80 hover:text-ink'
                  )}
                >
                  <span
                    className={cn(
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-semibold transition-colors',
                      isCurrent
                        ? 'bg-white/20 text-white'
                        : isCompleted
                          ? 'bg-status-success text-white'
                          : 'bg-canvas-secondary text-ink-secondary'
                    )}
                  >
                    {isCompleted ? (
                      <Check className="h-3 w-3" aria-hidden="true" />
                    ) : isLocked || needsSectionA ? (
                      <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                    ) : (
                      step.code
                    )}
                  </span>
                  <span className="flex min-w-0 flex-1 items-center gap-1 truncate">
                    <Icon
                      className={cn(
                        'hidden h-3 w-3 shrink-0 xl:inline-block',
                        isCurrent ? 'text-white/90' : 'text-ink-muted'
                      )}
                      aria-hidden="true"
                    />
                    <span className="truncate">{step.shortLabel}</span>
                  </span>
                </button>
              );
            })}
          </nav>
          <div className="mt-1.5 h-0.5 w-full overflow-hidden rounded-full bg-canvas-secondary/80">
            <div
              className="h-full rounded-full bg-accent transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {formError ? (
          <div
            role="alert"
            className="animate-dropdown-enter flex items-start gap-2.5 rounded-xl border border-status-danger/25 bg-status-danger-soft px-3.5 py-2.5 text-xs font-medium text-status-danger"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        ) : null}

        {/* Active Step Container (single minimal card, fits comfortably without endless scrolling) */}
        <Card key={activeStep.id} className="animate-card-enter overflow-hidden bg-surface/84">
          <CardHeader className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8.5 w-8.5 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <ActiveIcon className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-[14.5px] font-semibold tracking-[-0.01em] text-ink">
                  {activeStep.title}
                </h3>
                <p className="text-[11.5px] text-ink-secondary">{activeStep.subtitle}</p>
              </div>
            </div>

            {currentStep === 4 ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                leftIcon={<Plus className="h-3.5 w-3.5" />}
                onClick={() => {
                  setEditingCredential(null);
                  setIsCredModalOpen(true);
                }}
              >
                Add Credential
              </Button>
            ) : null}
          </CardHeader>

          <CardContent className="space-y-4 px-5 py-4">
            {/* STEP 0 — SECTION A: BASIC INFORMATION */}
            {currentStep === 0 ? (
              <>
                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                  <Input
                    label="Project Name *"
                    placeholder="e.g. Acme Analytics Platform"
                    value={name}
                    error={sectionAErrors.name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    required
                  />
                  <Input
                    label="Project Slug"
                    placeholder="acme-analytics-platform"
                    value={slug}
                    error={sectionAErrors.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      const next = e.target.value.toLowerCase();
                      setSlug(next);
                      if (sectionAErrors.slug) {
                        setSectionAErrors((prev) => ({ ...prev, slug: undefined }));
                      }
                    }}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12">
                  <div className="space-y-1.5 lg:col-span-4">
                    <label className="block text-[13px] font-medium text-ink">
                      Status
                    </label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                      className={SELECT_CLASSES}
                    >
                      {PROJECT_STATUS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="lg:col-span-8">
                    <ProjectImageUploader
                      existingImageUrl={existingImageUrl}
                      selectedFile={selectedImageFile}
                      removeExisting={removeImage}
                      onSelectFile={(file) => {
                        setSelectedImageFile(file);
                        setRemoveImage(false);
                      }}
                      onRemoveImage={() => {
                        setSelectedImageFile(null);
                        setExistingImageUrl(null);
                        setRemoveImage(true);
                      }}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-[13px] font-medium text-ink">
                      Tags
                    </label>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {tags.map((tag) => (
                        <Badge key={tag} variant="accent" className="gap-1 py-0.5 pr-1.5 pl-2">
                          <span>{tag}</span>
                          <button
                            type="button"
                            onClick={() => setTags(tags.filter((item) => item !== tag))}
                            aria-label={`Remove tag ${tag}`}
                            className="rounded-full p-0.5 hover:bg-accent/15"
                          >
                            <X className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addTag();
                        }
                      }}
                      placeholder="Add tag (e.g. client-portal, saas) and press Enter"
                      className="h-9.5 flex-1 rounded-xl border border-hairline bg-surface px-3.5 text-sm text-ink placeholder:text-ink-muted transition-all duration-150 hover:border-hairline-strong focus:border-accent focus:outline-none focus:ring-3 focus:ring-accent/15"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      leftIcon={<Plus className="h-3.5 w-3.5" />}
                      onClick={addTag}
                    >
                      Add Tag
                    </Button>
                  </div>
                </div>
              </>
            ) : null}

            {/* STEP 1 — SECTION B: TECHNOLOGY STACK */}
            {currentStep === 1 ? (
              <TechnologySelector value={technologies} onChange={setTechnologies} />
            ) : null}

            {/* STEP 2 — SECTION C: SERVER & SSH */}
            {currentStep === 2 ? (
              <ServerConfigurationForm
                servers={servers}
                sshPasswords={sshPasswords}
                existingVaultServerIds={
                  isEdit
                    ? Object.fromEntries(
                        servers.map((srv) => [
                          srv.id,
                          liveCredentials.some(
                            (cred) =>
                              cred.category === 'Server Login' &&
                              cred.has_password &&
                              Boolean(srv.ip_address) &&
                              cred.username === srv.ip_address
                          ),
                        ])
                      )
                    : {}
                }
                onChange={setServers}
                onSshPasswordChange={(serverId, password) =>
                  setSshPasswords((prev) => ({ ...prev, [serverId]: password }))
                }
              />
            ) : null}

            {/* STEP 3 — SECTION D: APPLICATION URLS */}
            {currentStep === 3 ? (
              <ApplicationUrlForm
                value={applicationUrls}
                hasExistingMongoUri={initialProject?.application_urls.has_mongodb_uri}
                maskedExistingMongoUri={
                  initialProject?.application_urls.mongodb_uri_masked
                }
                onChange={setApplicationUrls}
              />
            ) : null}

            {/* STEP 4 — SECTION E: CREDENTIALS VAULT */}
            {currentStep === 4 ? (
              !isEdit ? (
                stagedCredentials.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-hairline-strong bg-elevated/60 px-5 py-6 text-center">
                    <KeyRound className="mx-auto h-5 w-5 text-ink-muted" aria-hidden="true" />
                    <p className="mt-1.5 text-sm font-medium text-ink">
                      No credentials staged yet
                    </p>
                    <p className="mt-0.5 text-xs text-ink-secondary">
                      Click Add Credential above to save logins now, or add them later from Project Details.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {stagedCredentials.map((cred) => (
                      <div
                        key={cred.localId}
                        className="flex items-start justify-between gap-3 rounded-xl border border-hairline bg-elevated/75 p-3.5"
                      >
                        <div className="min-w-0 space-y-1 text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-ink">
                              {cred.title}
                            </span>
                            <Badge variant="accent">{cred.category}</Badge>
                          </div>
                          {cred.platform ? (
                            <p className="text-ink-secondary">Platform: {cred.platform}</p>
                          ) : null}
                          {cred.email || cred.username ? (
                            <p className="font-mono text-ink-muted">
                              {cred.email ?? cred.username}
                            </p>
                          ) : null}
                          {cred.password ? (
                            <p className="font-mono text-ink-muted">
                              Password: ••••••••••••
                            </p>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setStagedCredentials((prev) =>
                              prev.filter((item) => item.localId !== cred.localId)
                            )
                          }
                          aria-label={`Remove staged credential ${cred.title}`}
                          className="rounded-lg p-1.5 text-status-danger transition-colors hover:bg-status-danger-soft"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )
              ) : liveCredentials.length === 0 ? (
                <div className="rounded-xl border border-dashed border-hairline-strong bg-elevated/60 px-5 py-6 text-center">
                  <KeyRound className="mx-auto h-5 w-5 text-ink-muted" aria-hidden="true" />
                  <p className="mt-1.5 text-sm font-medium text-ink">
                    No vault credentials stored yet
                  </p>
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    Click Add Credential above to store encrypted passwords or API keys.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  {liveCredentials.map((cred) => (
                    <CredentialCard
                      key={cred.id}
                      credential={cred}
                      revealedData={revealedMap[cred.id] ?? null}
                      onRequestReveal={(target, copyField) =>
                        setRevealTarget({ credential: target, copyField })
                      }
                      onHideSecrets={(credId) =>
                        setRevealedMap((prev) => {
                          const next = { ...prev };
                          delete next[credId];
                          return next;
                        })
                      }
                      onEdit={(target) => {
                        setEditingCredential(target);
                        setIsCredModalOpen(true);
                      }}
                      onDelete={(target) => setDeleteCredTarget(target)}
                    />
                  ))}
                </div>
              )
            ) : null}

            {/* STEP 5 — SECTION F: OPTIONAL PROJECT DOCUMENTATION */}
            {currentStep === 5 ? (
              <ProjectDocumentationEditor
                value={technicalNotes}
                onChange={setTechnicalNotes}
              />
            ) : null}

            {/* Step Wizard Bottom Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline/80 pt-3.5">
              <div>
                {currentStep > 0 ? (
                  <Button
                    type="button"
                    variant="secondary"
                    leftIcon={<ArrowLeft className="h-4 w-4" />}
                    onClick={handlePrevStep}
                  >
                    Previous Section
                  </Button>
                ) : (
                  <p className="text-xs text-ink-muted">
                    Fill <span className="font-medium text-ink">Project Name *</span> to continue
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                {!isFinalStep ? (
                  <Button
                    type="button"
                    variant="primary"
                    onClick={handleNextStep}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <span>
                        Continue to Section {FORM_STEPS[currentStep + 1].code}
                      </span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    variant="primary"
                    isLoading={isSubmitting}
                    loadingText={isEdit ? 'Saving...' : 'Creating...'}
                    leftIcon={<Save className="h-4 w-4" />}
                  >
                    {isEdit ? 'Save Changes' : 'Create Project'}
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </form>

      {/* Modals for Credential Management (outside outer form to avoid nested forms) */}
      <CredentialForm
        isOpen={isCredModalOpen}
        initialCredential={editingCredential}
        onSave={handleSaveCredentialFromModal}
        onCancel={() => {
          setIsCredModalOpen(false);
          setEditingCredential(null);
        }}
      />

      <CredentialRevealDialog
        isOpen={Boolean(revealTarget)}
        targetLabel={revealTarget?.credential.title ?? 'credential'}
        onConfirm={handleConfirmReveal}
        onCancel={() => setRevealTarget(null)}
      />

      <ConfirmationDialog
        isOpen={Boolean(deleteCredTarget)}
        title="Delete Vault Credential"
        description={
          <span>
            Permanently remove{' '}
            <strong className="text-ink">{deleteCredTarget?.title}</strong> from
            this project&apos;s encrypted vault? This action cannot be undone.
          </span>
        }
        confirmLabel="Delete Credential"
        isLoading={isDeletingCred}
        onConfirm={() => void handleConfirmDeleteCredential()}
        onCancel={() => setDeleteCredTarget(null)}
      />
    </>
  );
}
