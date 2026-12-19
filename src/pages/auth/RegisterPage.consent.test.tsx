// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * LK-2: the sign-up form has an unticked-by-default "I am 18 or older and I
 * accept the Terms of Service and Privacy Policy" checkbox, links to /terms and
 * /privacy, blocks submit while unticked and sends acceptedTermsAndAge: true
 * once ticked.
 */
const mocks = vi.hoisted(() => ({
  register: vi.fn(async (_input: Record<string, unknown>) => ({ user: { id: 'u-x', role: 'tenant' }, bootstrap: false })),
}))

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    register: mocks.register,
    isAuthenticated: false,
    authReady: true,
    user: null,
    purgeLocalIdentity: vi.fn(async () => {}),
  }),
}))
vi.mock('../../lib/api/authClient', () => ({ apiAuthBootstrapNeeded: vi.fn(async () => false) }))
vi.mock('../../lib/sweetAlert', () => ({
  redirectToLogin: vi.fn(),
  showAuthError: vi.fn(async () => {}),
  showAuthWarning: vi.fn(async () => {}),
  showRegistrationCompleteAlert: vi.fn(async () => {}),
}))
vi.mock('../../components/PlacesAddressInput', () => ({ PlacesAddressInput: () => null }))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | null = null
let host: HTMLElement | null = null

beforeEach(() => {
  mocks.register.mockClear()
})

afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
  root = null
  host = null
})

function type(id: string, value: string) {
  const el = document.getElementById(id) as HTMLInputElement | null
  if (!el) throw new Error(`missing input #${id}`)
  const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')?.set
  setter?.call(el, value)
  el.dispatchEvent(new Event('input', { bubbles: true }))
}

function button(label: string): HTMLButtonElement {
  const b = Array.from(document.querySelectorAll('button')).find((x) => x.textContent?.trim() === label)
  if (!b) throw new Error(`missing button "${label}"`)
  return b as HTMLButtonElement
}

function checkbox(): HTMLInputElement {
  const el = document.getElementById('reg-accept-terms') as HTMLInputElement | null
  if (!el) throw new Error('missing consent checkbox')
  return el
}

async function renderPage() {
  const { default: RegisterPage } = await import('./RegisterPage')
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
  await act(async () => {
    root!.render(
      <MemoryRouter initialEntries={['/register']}>
        <RegisterPage />
      </MemoryRouter>,
    )
  })
}

/** Fill step 1 and continue to step 3 (Applicant / Tenant needs no extra info). */
async function goToFinalStep() {
  // Test-only form values (not real people or credentials).
  await act(async () => {
    type('reg-first', 'Test')
    type('reg-last', 'Person')
    type('reg-email', 'person@example.test')
    type('reg-phone', '0000000000')
    type('reg-password', 'test-only-passphrase-1')
    type('reg-confirm', 'test-only-passphrase-1')
  })
  await act(async () => {
    button('Continue').click()
  })
  await act(async () => {
    button('Continue').click()
  })
  expect(button('Create account')).toBeTruthy()
}

async function submitForm() {
  const form = host!.querySelector('form')
  if (!form) throw new Error('missing form')
  await act(async () => {
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
  })
}

describe('LK-2: sign-up 18+ and Terms/Privacy checkbox', () => {
  it('renders unticked by default with links to /terms and /privacy', async () => {
    await renderPage()
    const box = checkbox()
    expect(box.type).toBe('checkbox')
    expect(box.checked).toBe(false)
    const label = box.closest('label')!
    expect(label.textContent).toContain('I am 18 or older and I accept the Terms of Service and Privacy Policy')
    const hrefs = Array.from(label.querySelectorAll('a')).map((a) => [a.getAttribute('href'), a.getAttribute('target'), a.getAttribute('rel')])
    expect(hrefs).toEqual([
      ['/terms', '_blank', 'noopener noreferrer'],
      ['/privacy', '_blank', 'noopener noreferrer'],
    ])
  })

  it('blocks submit while unticked and shows a validation error', async () => {
    await renderPage()
    await goToFinalStep()
    await submitForm()
    expect(mocks.register).not.toHaveBeenCalled()
    const alert = document.getElementById('reg-accept-terms-error')
    expect(alert?.getAttribute('role')).toBe('alert')
    expect(alert?.textContent).toMatch(/18 or older/)
  })

  it('sends acceptedTermsAndAge: true once ticked', async () => {
    await renderPage()
    await goToFinalStep()
    await act(async () => {
      checkbox().click()
    })
    await submitForm()
    expect(mocks.register).toHaveBeenCalledTimes(1)
    expect(mocks.register.mock.calls[0]?.[0]).toMatchObject({ acceptedTermsAndAge: true })
  })
})
