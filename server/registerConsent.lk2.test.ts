/**
 * LK-2: public sign-up must send acceptedTermsAndAge === true (18+ and
 * Terms/Privacy accepted). The first-user bootstrap (empty users table) is
 * exempt so fresh installs keep working.
 *
 * Calls registerUser() directly with the database layer faked; the route in
 * server/index.ts turns the thrown `.status = 400` into
 * `{ error: 'register_failed', message }` with status 400.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const db = vi.hoisted(() => ({
  userCount: 1,
  inserted: [] as Array<{ id: string; email: string; metadata: string }>,
}))

vi.mock('./db.js', () => ({
  query: vi.fn(async (sqlRaw: string, params: unknown[] = []) => {
    const sql = sqlRaw.replace(/\s+/g, ' ').trim()
    if (/SELECT COUNT\(\*\)/i.test(sql)) return [{ n: String(db.userCount) }]
    if (sql.startsWith('INSERT INTO users')) {
      db.inserted.push({ id: String(params[0]), email: String(params[2]), metadata: String(params[8]) })
      return []
    }
    if (sql.includes('WHERE u.id = $1::uuid')) {
      const hit = db.inserted.find((r) => r.id === params[0])
      if (!hit) return []
      return [
        {
          id: hit.id,
          email: hit.email,
          password_hash: '!',
          first_name: 'New',
          last_name: 'Person',
          phone: '0820000000',
          role: 'END_USER',
          active: true,
          client_id: null,
          metadata: JSON.parse(hit.metadata) as Record<string, unknown>,
          agency_fe: null,
        },
      ]
    }
    // findUserByEmail, entity_id_map lookups, other writes: nothing found.
    return []
  }),
}))

vi.mock('./entityMap.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./entityMap.js')>()
  let n = 0
  return {
    ...actual,
    ensureUuid: vi.fn(async () => `e1000001-0001-4000-8000-${String(++n).padStart(12, '0')}`),
    resolveUuid: vi.fn(async () => null),
  }
})

vi.mock('./idMapCache.js', () => ({
  loadIdMapCache: vi.fn(async () => ({})),
  feAgencyFromCache: vi.fn(() => null),
}))

const { registerUser } = await import('./auth')

const PW = ['lk2', 'fixture', 'pw', 'long'].join('-')
const base = (email: string) => ({
  email,
  password: PW,
  firstName: 'New',
  lastName: 'Person',
  phone: '0820000000',
  role: 'tenant',
})

beforeEach(() => {
  db.userCount = 1
  db.inserted = []
})

describe('LK-2: register requires acceptedTermsAndAge on public sign-up', () => {
  it('missing acceptedTermsAndAge is a 400 and nothing is inserted', async () => {
    await expect(registerUser(base('missing@example.test'))).rejects.toMatchObject({
      status: 400,
      message: expect.stringMatching(/18 or older/),
    })
    expect(db.inserted).toHaveLength(0)
  })

  it('acceptedTermsAndAge: false is a 400 and nothing is inserted', async () => {
    await expect(
      registerUser({ ...base('false@example.test'), acceptedTermsAndAge: false }),
    ).rejects.toMatchObject({ status: 400 })
    expect(db.inserted).toHaveLength(0)
  })

  it('acceptedTermsAndAge: true registers the user', async () => {
    const result = await registerUser({ ...base('yes@example.test'), acceptedTermsAndAge: true })
    expect(result.bootstrap).toBe(false)
    expect(db.inserted).toHaveLength(1)
  })

  it('the first-user bootstrap still works without acceptedTermsAndAge', async () => {
    db.userCount = 0
    const result = await registerUser(base('first@example.test'))
    expect(result.bootstrap).toBe(true)
    expect(db.inserted).toHaveLength(1)
  })
})
