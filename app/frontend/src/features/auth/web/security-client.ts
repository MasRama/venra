import type {
  AuthError,
  AuthSuccess,
  ConfirmPasswordInput,
  RecoveryCodesResponse,
  RevokeSessionsResponse,
  SessionsResponse,
  TwoFactorChallengeInput,
  TwoFactorChallengeResponse,
  TwoFactorCodeInput,
  TwoFactorSetupResponse,
  TwoFactorStatusResponse,
} from '../contract';
import { createSend } from '../../../shared/http/request';
import { apiFetch } from './csrf';

export interface SecurityClient {
  completeTwoFactor(input: TwoFactorChallengeInput): Promise<TwoFactorChallengeResponse>;
  listSessions(): Promise<SessionsResponse>;
  revokeSession(id: string): Promise<RevokeSessionsResponse>;
  revokeOtherSessions(): Promise<RevokeSessionsResponse>;
  twoFactorStatus(): Promise<TwoFactorStatusResponse>;
  startTwoFactorSetup(input: ConfirmPasswordInput): Promise<TwoFactorSetupResponse>;
  enableTwoFactor(input: TwoFactorCodeInput): Promise<RecoveryCodesResponse>;
  disableTwoFactor(input: ConfirmPasswordInput): Promise<AuthSuccess | AuthError>;
  regenerateRecoveryCodes(input: ConfirmPasswordInput): Promise<RecoveryCodesResponse>;
}

export function createSecurityClient(baseUrl = '/api/auth'): SecurityClient {
  const send = createSend(baseUrl, apiFetch);

  return {
    completeTwoFactor: (input) => send('POST', '/two-factor/challenge', input),
    listSessions: () => send('GET', '/sessions'),
    revokeSession: (id) => send('DELETE', `/sessions/${encodeURIComponent(id)}`),
    revokeOtherSessions: () => send('POST', '/sessions/revoke-others'),
    twoFactorStatus: () => send('GET', '/two-factor'),
    startTwoFactorSetup: (input) => send('POST', '/two-factor/setup', input),
    enableTwoFactor: (input) => send('POST', '/two-factor/enable', input),
    disableTwoFactor: (input) => send('POST', '/two-factor/disable', input),
    regenerateRecoveryCodes: (input) => send('POST', '/two-factor/recovery-codes', input),
  };
}
