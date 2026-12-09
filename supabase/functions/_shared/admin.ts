// Admin account-management Edge Functions shared helpers.
// Pattern: verify the caller's JWT with the anon client, then perform the
// privileged operation with the service-role client (design.md D3).
import { createClient } from 'jsr:@supabase/supabase-js@2';

export type AdminContext = {
  adminUserId: string;
  service: ReturnType<typeof createClient>;
};

export async function requireAdmin(req: Request): Promise<AdminContext> {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader) throw new HttpError(401, 'missing Authorization header');

  const verify = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader } } },
  );
  const { data, error } = await verify.auth.getUser();
  if (error || !data.user) throw new HttpError(401, 'invalid or expired token');
  const callerId = data.user.id;

  const service = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );
  const { data: profile, error: profileError } = await service
    .from('profiles')
    .select('role, active')
    .eq('id', callerId)
    .single();
  if (profileError || !profile) throw new HttpError(403, 'profile not found');
  if (!profile.active || profile.role !== 'admin') throw new HttpError(403, 'admin only');

  return { adminUserId: callerId, service };
}

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function syntheticEmail(username: string): string {
  return `${username.trim().toLowerCase()}@parkir.local`;
}

/** 12-char password: letters, digits and a symbol — generated client-side per design D3. */
export function assertStrongPassword(password: string): void {
  if (typeof password !== 'string' || password.length < 8) {
    throw new HttpError(400, 'password must be at least 8 characters');
  }
}

export async function audit(
  service: ReturnType<typeof createClient>,
  adminUserId: string,
  action: string,
  entity: string,
  entityId: string,
  detail: Record<string, unknown>,
): Promise<void> {
  await service.from('audit_log').insert({
    user_id: adminUserId,
    action,
    entity,
    entity_id: entityId,
    detail,
  });
}
