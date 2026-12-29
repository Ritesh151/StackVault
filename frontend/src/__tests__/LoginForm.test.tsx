import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { LoginForm } from '@/components/auth/LoginForm';
import { ToastProvider } from '@/components/ui/ToastProvider';
import { AuthProvider } from '@/lib/auth-context';
import { authService } from '@/services/auth.service';
import { ApiRequestError } from '@/types/api';
import type { User } from '@/types/auth';

const mockReplace = vi.fn();
const mockRefresh = vi.fn();
let mockFromParam: string | null = null;

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: mockReplace,
    refresh: mockRefresh,
    push: vi.fn(),
  }),
  useSearchParams: () => ({
    get: (key: string) => (key === 'from' ? mockFromParam : null),
  }),
}));

const sampleUser: User = {
  id: 'user-1',
  full_name: 'Admin User',
  email: 'admin@example.com',
  role: 'admin',
  is_active: true,
  created_at: '2026-12-29T10:00:00Z',
  updated_at: '2026-12-29T10:00:00Z',
};

function renderLoginForm() {
  return render(
    <ToastProvider>
      <AuthProvider>
        <LoginForm />
      </AuthProvider>
    </ToastProvider>
  );
}

describe('LoginForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFromParam = null;
  });

  it('validates required fields and email format before submitting', async () => {
    const loginSpy = vi.spyOn(authService, 'login');
    renderLoginForm();

    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Email address is required.')).toBeTruthy();
    expect(screen.getByText('Password is required.')).toBeTruthy();
    expect(loginSpy).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'invalid-email' },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: 'Secret123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(
      await screen.findByText('Please enter a valid email address.')
    ).toBeTruthy();
    expect(loginSpy).not.toHaveBeenCalled();
  });

  it('toggles password visibility cleanly', () => {
    renderLoginForm();
    const passwordInput = screen.getByLabelText(/^password$/i) as HTMLInputElement;
    expect(passwordInput.type).toBe('password');

    fireEvent.click(screen.getByRole('button', { name: /show password/i }));
    expect(passwordInput.type).toBe('text');

    fireEvent.click(screen.getByRole('button', { name: /hide password/i }));
    expect(passwordInput.type).toBe('password');
  });

  it('submits valid credentials once, prevents duplicates, and redirects to dashboard', async () => {
    let resolveLogin!: (user: User) => void;
    const pendingPromise = new Promise<User>((resolve) => {
      resolveLogin = resolve;
    });
    const loginSpy = vi
      .spyOn(authService, 'login')
      .mockReturnValueOnce(pendingPromise);

    renderLoginForm();

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: '  admin@example.com  ' },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: 'AdminPass123!' },
    });

    const submitBtn = screen.getByRole('button', { name: /sign in/i });
    fireEvent.click(submitBtn);
    fireEvent.click(submitBtn);

    expect(loginSpy).toHaveBeenCalledTimes(1);
    expect(loginSpy).toHaveBeenCalledWith({
      email: 'admin@example.com',
      password: 'AdminPass123!',
    });

    resolveLogin(sampleUser);

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/dashboard');
      expect(mockRefresh).toHaveBeenCalled();
    });
  });

  it('sanitizes redirect parameter to block open redirects', async () => {
    mockFromParam = '//evil.example.com';
    vi.spyOn(authService, 'login').mockResolvedValueOnce(sampleUser);

    renderLoginForm();
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'admin@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: 'AdminPass123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/dashboard');
    });
  });

  it('displays server authentication errors cleanly', async () => {
    vi.spyOn(authService, 'login').mockRejectedValueOnce(
      new ApiRequestError('Invalid email or password.', 401, 'INVALID_CREDENTIALS')
    );

    renderLoginForm();
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'admin@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: 'WrongPass123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(
      await screen.findByText('Invalid email or password.')
    ).toBeTruthy();
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
