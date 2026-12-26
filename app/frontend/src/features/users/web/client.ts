import type {
  AvatarUploadResponse,
  CreateUserInput,
  DeleteUsersInput,
  DeleteUsersResponse,
  EditingResponse,
  ManagedUserResponse,
  ProfileInput,
  ResetUserPasswordInput,
  UpdateProfileResponse,
  UpdateUserInput,
  UpdateUserResponse,
  UserProfileResponse,
  UsersEditingResponse,
  UsersResponse,
} from '../contract';
import { createSend, queryString } from '../../../shared/http/request';
import type { UsersWebCsrf } from './host';

export interface UsersClient {
  me(): Promise<UserProfileResponse>;
  updateProfile(input: ProfileInput): Promise<UpdateProfileResponse>;
  listUsers(input?: { page?: number; limit?: number; search?: string }): Promise<UsersResponse>;
  createUser(input: CreateUserInput): Promise<ManagedUserResponse>;
  updateUser(id: string, input: UpdateUserInput): Promise<UpdateUserResponse>;
  resetPassword(id: string, input: ResetUserPasswordInput): Promise<ManagedUserResponse>;
  deleteUsers(input: DeleteUsersInput): Promise<DeleteUsersResponse>;
  uploadAvatar(file: File): Promise<AvatarUploadResponse>;
  listEditing(): Promise<UsersEditingResponse>;
  startEditing(id: string): Promise<EditingResponse>;
  stopEditing(id: string): Promise<EditingResponse>;
}

export interface UsersClientOptions {
  baseUrl?: string;
  assetsBaseUrl?: string;
  /**
   * CSRF provider for state-changing requests. Supplied by the caller —
   * usually the page's `UsersWebHost` from the application binding. Without
   * it, mutations reach the server without a CSRF token and fail closed
   * there instead of masking the missing provider.
   */
  csrf?: UsersWebCsrf;
}

export function createUsersClient(options: UsersClientOptions = {}): UsersClient {
  const { baseUrl = '/api/users', assetsBaseUrl = '/api/assets', csrf } = options;

  /** Same-origin `fetch` carrying the session cookie and, on writes, the host's CSRF token. */
  const apiFetch: typeof fetch = async (input, init = {}) => {
    const method = (init.method ?? 'GET').toUpperCase();
    if (method !== 'GET' && method !== 'HEAD') await csrf?.ensureToken();
    return fetch(input, { ...init, credentials: 'include', headers: csrf ? csrf.headers(init.headers) : init.headers });
  };
  const users = createSend(baseUrl, apiFetch);
  const assets = createSend(assetsBaseUrl, apiFetch);

  return {
    me: () => users('GET', '/me'),
    updateProfile: (input) => users('PATCH', '/me', input),
    listUsers: ({ page = 1, limit = 10, search = '' } = {}) => users('GET', queryString({ page, limit, search })),
    createUser: (input) => users('POST', '', input),
    updateUser: (id, input) => users('PUT', `/${encodeURIComponent(id)}`, input),
    resetPassword: (id, input) => users('POST', `/${encodeURIComponent(id)}/reset-password`, input),
    deleteUsers: (input) => users('DELETE', '', input),
    uploadAvatar: (file) => {
      const form = new FormData();
      form.set('file', file);
      return assets('POST', '/avatar', form);
    },
    listEditing: () => users('GET', '/editing'),
    startEditing: (id) => users('PUT', `/${encodeURIComponent(id)}/editing`),
    stopEditing: (id) => users('DELETE', `/${encodeURIComponent(id)}/editing`),
  };
}
