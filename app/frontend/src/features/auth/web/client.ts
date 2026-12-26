import type { AuthError, AuthSuccess, ChangePasswordInput, ChangePasswordResponse, CurrentUserResponse, LoginInput, LoginResponse, RegisterInput, RegisterResponse } from '../contract';
import { createSend } from '../../../shared/http/request';
import { apiFetch } from './csrf';

export interface AuthClient {
  register(input: RegisterInput): Promise<RegisterResponse>;
  login(input: LoginInput): Promise<LoginResponse>;
  changePassword(input: ChangePasswordInput): Promise<ChangePasswordResponse>;
  me(): Promise<CurrentUserResponse>;
  logout(): Promise<AuthSuccess | AuthError>;
}

export function createAuthClient(baseUrl = '/api/auth'): AuthClient {
  const send = createSend(baseUrl, apiFetch);

  return {
    register: (input) => send('POST', '/register', input),
    login: (input) => send('POST', '/login', input),
    changePassword: (input) => send('POST', '/change-password', input),
    me: () => send('GET', '/me'),
    logout: () => send('POST', '/logout'),
  };
}
