// admin-set-active: deactivates or reactivates an attendant (no hard delete).
import { json, handleOptions } from '../_shared/mod.ts';
import { requireAdmin, HttpError, audit } from '../_shared/admin.ts';

Deno.serve(async (req) => {
  const pre = handleOptions(req);
  if (pre) return pre;
  try {
    const { adminUserId, service } = await requireAdmin(req);
    const { user_id, active } = await req.json();
    if (!user_id || typeof active !== 'boolean') {
      throw new HttpError(400, 'user_id and boolean active are required');
    }
    if (user_id === adminUserId) throw new HttpError(400, 'cannot change your own activation');

    const { error } = await service.from('profiles').update({ active }).eq('id', user_id);
    if (error) throw new HttpError(400, error.message);

    await audit(service, adminUserId, active ? 'reactivate' : 'deactivate', 'profiles', user_id, {});
    return json({ ok: true });
  } catch (e) {
    const status = e instanceof HttpError ? e.status : 500;
    return json({ error: e.message }, status);
  }
});
