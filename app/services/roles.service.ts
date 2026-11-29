// app/services/roles.service.ts
import { apiFetch } from "~/lib/api-client";
import type { PermissionKey, Role } from "~/types/domain";
import { PATHS } from "./paths";

export interface Pagiantion<T> {
  count: number;
  results: T;
  nextQuery?: string;
  prevQuery?: string;
}

interface RawRole {
  id?: string;
  roleId?: string;
  name: string;
  permissions: Record<PermissionKey, boolean>;
  locked?: boolean;
}

interface RolesResponse extends Pagiantion<RawRole[]> {}

function toRole(raw: RawRole): Role {
  const id = raw.roleId ?? raw.id ?? "";
  const fullAccess = Boolean((raw.permissions as Record<string, boolean>)?.FULL_ACCESS);
  return {
    id,
    name: raw.name,
    permissions: raw.permissions ?? ({} as Record<PermissionKey, boolean>),
    locked: Boolean(raw.locked || fullAccess),
  };
}

export async function getRoles(): Promise<Role[]> {
  const response = await apiFetch<RolesResponse>(`${PATHS.roles}?limit=100`);
  const items = Array.isArray(response) ? response : (response?.results ?? []);
  return items.map(toRole);
}

export async function updateRolePermissions(
  roleId: string,
  permissionsPatch: Partial<Record<PermissionKey, boolean>>,
  currentPermissions?: Record<PermissionKey, boolean>,
): Promise<void> {
  let basePermissions = currentPermissions;
  if (!basePermissions) {
    const existing = await apiFetch<RawRole>(`${PATHS.roles}/${roleId}`);
    basePermissions = existing.permissions ?? ({} as Record<PermissionKey, boolean>);
  }

  const updatedPermissions = {
    ...basePermissions,
    ...permissionsPatch,
  };

  await apiFetch<unknown>(`${PATHS.roles}/${roleId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ permissions: updatedPermissions }),
  });
}

export async function updatePermission(
  roleId: string,
  permission: PermissionKey,
  enabled: boolean,
  currentPermissions?: Record<PermissionKey, boolean>,
): Promise<void> {
  await updateRolePermissions(
    roleId,
    { [permission]: enabled },
    currentPermissions,
  );
}
