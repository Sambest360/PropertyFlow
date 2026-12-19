import { readFileSync } from 'node:fs'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'

/**
 * LK-2: a privacy notice sits directly under the submit button of the shared
 * enquiry/viewing form (`enquiryFormFields`), which renders in both the
 * desktop aside form and the mobile FullScreenSheet form, for both "Register
 * interest" and "Book a viewing".
 *
 * SOURCE SCAN on comment-stripped code, same approach as ListingDetail.t3.test.ts
 * (the full page needs the store, auth and router to render).
 */
function codeOf(path: string): string {
  const src = readFileSync(path, 'utf8')
  const sf = ts.createSourceFile(path, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  return ts.createPrinter({ removeComments: true }).printFile(sf).replace(/\s+/g, ' ')
}
function between(code: string, start: string, end: string): string {
  const a = code.indexOf(start)
  const b = code.indexOf(end, a + 1)
  if (a < 0 || b < 0) throw new Error(`slice not found: ${start} … ${end}`)
  return code.slice(a, b)
}

const page = codeOf('src/pages/market/ListingDetail.tsx')
const fields = between(page, 'const enquiryFormFields = (', 'const mobileCtaLabel')

describe('LK-2: privacy notice under the enquiry/viewing submit button', () => {
  it('the notice text and a /privacy link are inside the shared enquiry form fields', () => {
    expect(fields).toContain('We share these details with the listing agent. See our')
    expect(fields).toMatch(/<Link to="\/privacy"[^>]*> Privacy Policy <\/Link>/)
  })

  it('the notice comes right after the submit button', () => {
    const submit = fields.indexOf('<Button type="submit"')
    const submitEnd = fields.indexOf('</Button>', submit)
    const notice = fields.indexOf('We share these details with the listing agent.')
    expect(submit).toBeGreaterThan(-1)
    expect(notice).toBeGreaterThan(submitEnd)
    expect(fields.slice(submitEnd, notice)).not.toContain('<Button')
  })

  it('the shared fields render in both the desktop and mobile enquiry forms', () => {
    expect(page.split('{enquiryFormFields}').length - 1).toBe(2)
  })
})
