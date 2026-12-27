// admin-create-user: creates a penjaga account (pre-confirmed synthetic email)
// with the caller-provided generated password, plus its profile and an audit row.
import { json, handleOptions } from '../_shared/mod.ts';
import { requireAdmin, HttpError, syntheticEmail, assertStrongPassword, audit } from '../_shared/admin.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';

Deno.serve(async (req) => {
  const pre = handleOptions(req);
  if (pre) return pre;
  try {
    const { adminUserId, service } = await requireAdmin(req);
    const { name, username, password } = await req.json();
    if (!name || typeof name !== 'string' || !name.trim()) throw new HttpError(400, 'name is required');
    if (!username || typeof username !== 'string' || !/^[a-z0-9._-]+$/i.test(username.trim())) {
      throw new HttpError(400, 'username must contain only letters, digits, dot, dash, underscore');
    }
    assertStrongPassword(password);
    const cleanUsername = username.trim().toLowerCase();
    const email = syntheticEmail(cleanUsername);

    const { data: created, error: createError } = await service.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: name.trim() },
    });
    if (createError) throw new HttpError(400, createError.message);

    const { error: profileError } = await service.from('profiles').upsert({
      id: created.user!.id,
      username: cleanUsername,
      full_name: name.trim(),
      email,
      role: 'penjaga',
      active: true,
      must_change_password: false,
    });
    if (profileError) {
      // roll back the auth user so no partial account remains
      await service.auth.admin.deleteUser(created.user!.id);
      throw new HttpError(400, profileError.message);
    }

    await audit(service, adminUserId, 'create_user', 'profiles', created.user!.id, { username: cleanUsername, name: name.trim() });
    return json({ user_id: created.user!.id, username: cleanUsername, email });
  } catch (e) {
    const status = e instanceof HttpError ? e.status : 500;
    return json({ error: e.message }, status);
  }
});
