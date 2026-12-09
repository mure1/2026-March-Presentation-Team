import { requireApiUser } from '../../../lib/auth';
import { createUser, listLeaders, listManageable, validate } from '../../../lib/users';

export async function GET() {
  const auth = await requireApiUser(['superuser', 'leader']);
  if ('error' in auth) return auth.error;
  return Response.json({
    users: await listManageable(auth.user.role),
    leaders: await listLeaders(),
  });
}

export async function POST(request: Request) {
  const auth = await requireApiUser(['superuser', 'leader']);
  if ('error' in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const { data, errors } = validate(body ?? {}, true);
  if (errors.length) return Response.json({ error: errors.join('\n') }, { status: 400 });

  const r = await createUser(auth.user.role, data);
  return 'error' in r
    ? Response.json({ error: r.error }, { status: r.status })
    : Response.json({ user: r.user }, { status: 201 });
}
