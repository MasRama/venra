import type {
  CreateRoleInput,
  DeleteRolesInput,
  DeleteRolesResponse,
  EditingResponse,
  PermissionsResponse,
  RoleResponse,
  RolesEditingResponse,
  RolesResponse,
  UpdateRoleInput,
  UpdateRoleResponse,
} from '../contract';
import { createSend } from '../../../shared/http/request';
import { apiFetch } from './csrf';

export interface AccessClient {
  listRoles(): Promise<RolesResponse>;
  listPermissions(): Promise<PermissionsResponse>;
  createRole(input: CreateRoleInput): Promise<RoleResponse>;
  updateRole(id: string, input: UpdateRoleInput): Promise<UpdateRoleResponse>;
  deleteRoles(input: DeleteRolesInput): Promise<DeleteRolesResponse>;
  listEditing(): Promise<RolesEditingResponse>;
  startEditing(id: string): Promise<EditingResponse>;
  stopEditing(id: string): Promise<EditingResponse>;
}

export function createAccessClient(baseUrl = '/api/roles'): AccessClient {
  const send = createSend(baseUrl, apiFetch);

  return {
    listRoles: () => send('GET', ''),
    listPermissions: () => send('GET', '/permissions'),
    createRole: (input) => send('POST', '', input),
    updateRole: (id, input) => send('PUT', `/${encodeURIComponent(id)}`, input),
    deleteRoles: (input) => send('DELETE', '', input),
    listEditing: () => send('GET', '/editing'),
    startEditing: (id) => send('PUT', `/${encodeURIComponent(id)}/editing`),
    stopEditing: (id) => send('DELETE', `/${encodeURIComponent(id)}/editing`),
  };
}
