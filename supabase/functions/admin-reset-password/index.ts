// admin-reset-password: sets a new (caller-generated) password for an account.
import { json, handleOptions } from '../_shared/mod.ts';
import { requireAdmin, HttpError, assertStrongPassword, audit } from '../_shared/admin.ts';

Deno.serve(async (req) => {
  const pre = handleOptions(req);
  if (pre) return pre;
  try {
    const { adminUserId, service } = await requireAdmin(req);
    const { user_id, password } = await req.json();
    if (!user_id) throw new HttpError(400, 'user_id is required');
    assertStrongPassword(password);

    const { error } = await service.auth.admin.updateUserById(user_id, { password });
    if (error) throw new HttpError(400, error.message);

    await audit(service, adminUserId, 'reset_password', 'profiles', user_id, {});
    return json({ ok: true });
  } catch (e) {
    const status = e instanceof HttpError ? e.status : 500;
    return json({ error: e.message }, status);
  }
});
