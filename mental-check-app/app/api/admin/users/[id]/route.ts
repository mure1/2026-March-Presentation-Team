import { requireApiUser } from '../../../../lib/auth';
import { deleteUser, getUser, updateUser, validate } from '../../../../lib/users';

type Ctx = { params: Promise<{ id: string }> };

async function loadTarget(ctx: Ctx) {
  const id = Number((await ctx.params).id);
  return Number.isInteger(id) ? getUser(id) : null;
}

export async function PATCH(request: Request, ctx: Ctx) {
  const auth = await requireApiUser(['superuser', 'leader']);
  if ('error' in auth) return auth.error;

  const target = await loadTarget(ctx);
  if (!target) return Response.json({ error: 'ユーザーが見つかりません' }, { status: 404 });

  const body = await request.json().catch(() => null);
  const { data, errors } = validate(body ?? {}, false);
  if (errors.length) return Response.json({ error: errors.join('\n') }, { status: 400 });

  const r = await updateUser(auth.user.role, target, data);
  return 'error' in r
    ? Response.json({ error: r.error }, { status: r.status })
    : Response.json({ user: r.user });
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const auth = await requireApiUser(['superuser', 'leader']);
  if ('error' in auth) return auth.error;

  const target = await loadTarget(ctx);
  if (!target) return Response.json({ error: 'ユーザーが見つかりません' }, { status: 404 });

  const r = await deleteUser(auth.user.role, target);
  return 'error' in r ? Response.json({ error: r.error }, { status: r.status }) : Response.json({ ok: true });
}
