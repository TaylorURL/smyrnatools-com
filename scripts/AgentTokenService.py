#!/usr/bin/env python3
"""Mint, list and revoke agent tokens for Smyrna Tools.

An agent token lets an unattended tool (a scheduled agent with no browser) call
the edge functions as one user, by sending `X-Agent-Token`. Only its SHA-256 is
stored. This talks to the production database through the Supabase management
API with the Supabase CLI's own login, so it needs `supabase login` on this
machine and nothing else.

  AgentTokenService.py mint --email you@example.com --label "Daily asset routine" \
      [--expires-days 365] [--keychain "Smyrna Tools Agent"]
  AgentTokenService.py list
  AgentTokenService.py revoke <token id>

`mint` prints the token once. With --keychain it goes straight into the macOS
login keychain under that service name instead (account: the label), and is
never printed.
"""
import argparse, base64, hashlib, json, os, re, secrets, subprocess, sys, urllib.request

PROJECT_REF = os.environ.get('SUPABASE_PROJECT_REF', 'hzudmeptzciqukwlroos')
TOKEN_PREFIX = 'smy_agent_'
UUID_RE = re.compile(r'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')


def cli_token():
    if os.environ.get('SUPABASE_ACCESS_TOKEN'):
        return os.environ['SUPABASE_ACCESS_TOKEN']
    raw = subprocess.run(['security', 'find-generic-password', '-s', 'Supabase CLI', '-a', 'access-token', '-w'],
                         capture_output=True, text=True).stdout.strip()
    if not raw:
        sys.exit('No Supabase CLI login found. Run `npx supabase login` first.')
    if raw.startswith('go-keyring-base64:'):
        raw = base64.b64decode(raw[len('go-keyring-base64:'):]).decode()
    return raw


def sql(query):
    req = urllib.request.Request(
        f'https://api.supabase.com/v1/projects/{PROJECT_REF}/database/query',
        data=json.dumps({'query': query}).encode(),
        headers={'Authorization': f'Bearer {cli_token()}', 'Content-Type': 'application/json',
                 'User-Agent': 'smyrnatools-agent-token'},
        method='POST')
    with urllib.request.urlopen(req) as r:
        return json.loads(r.read() or b'[]')


def lit(s):
    return "'" + str(s).replace("'", "''") + "'"


def cmd_mint(a):
    rows = sql(f'select id from public.users where lower(email) = lower({lit(a.email)})')
    if not rows:
        sys.exit(f'No Smyrna Tools user with email {a.email}')
    user_id = rows[0]['id']
    token = TOKEN_PREFIX + secrets.token_urlsafe(32)
    digest = hashlib.sha256(token.encode()).hexdigest()
    expires = f"now() + interval '{int(a.expires_days)} days'" if a.expires_days else 'null'
    row = sql(f'''insert into public.users_agent_tokens (user_id, label, token_hash, expires_at)
        values ({lit(user_id)}, {lit(a.label)}, {lit(digest)}, {expires})
        returning id, expires_at''')[0]
    if a.keychain:
        r = subprocess.run(['security', 'add-generic-password', '-U', '-s', a.keychain, '-a', a.label,
                            '-w', token, '-T', '/usr/bin/security'], capture_output=True, text=True)
        if r.returncode != 0:
            sql(f"update public.users_agent_tokens set revoked_at = now() where id = {lit(row['id'])}")
            sys.exit(f'Could not save to the keychain, token revoked: {r.stderr.strip()}')
        print(json.dumps({'id': row['id'], 'user_id': user_id, 'expires_at': row['expires_at'],
                          'keychain': {'service': a.keychain, 'account': a.label}}))
    else:
        print(json.dumps({'id': row['id'], 'user_id': user_id, 'expires_at': row['expires_at'], 'token': token}))


def cmd_list(_):
    for r in sql('''select t.id, u.email, t.label, t.created_at, t.last_used_at, t.expires_at, t.revoked_at
            from public.users_agent_tokens t join public.users u on u.id = t.user_id order by t.created_at'''):
        print(json.dumps(r))


def cmd_revoke(a):
    if not UUID_RE.match(a.id):
        sys.exit('Give the token id from `list`.')
    rows = sql(f'''update public.users_agent_tokens set revoked_at = now()
        where id = {lit(a.id)} and revoked_at is null returning id, label''')
    print(json.dumps(rows[0] if rows else {'result': 'not found or already revoked'}))


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest='cmd', required=True)
    m = sub.add_parser('mint')
    m.add_argument('--email', required=True)
    m.add_argument('--label', required=True)
    m.add_argument('--expires-days', type=int, default=365)
    m.add_argument('--keychain')
    sub.add_parser('list')
    r = sub.add_parser('revoke')
    r.add_argument('id')
    a = p.parse_args()
    {'mint': cmd_mint, 'list': cmd_list, 'revoke': cmd_revoke}[a.cmd](a)
