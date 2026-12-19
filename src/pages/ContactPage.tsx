import { Link } from 'react-router-dom'
import { usePageMeta } from '../hooks/usePageMeta'
import { LEGAL_ENTITY } from '../lib/legalEntity'
import { Entity, List, Section } from './legal/LegalPage'
import { LIST_WITH_US_PATH } from './auth/registerRole'

/**
 * Public contact page (T5 footer). The addresses come from src/lib/legalEntity.ts,
 * which Samuel fills in (spec r4 T6); a blank one shows a "to be confirmed" marker.
 */
export default function ContactPage() {
  const brand = LEGAL_ENTITY.brand
  usePageMeta({ title: 'Contact us', description: `How to reach ${brand}.`, path: '/contact' })
  return (
    <article className="mx-auto max-w-3xl space-y-8 px-4 py-10 sm:px-6">
      <header className="space-y-2 border-b border-primary-100 pb-6">
        <h1 className="font-display text-3xl font-semibold text-ink">Contact us</h1>
      </header>
      <Section title="General questions">
        <p>
          Email <Entity field="supportEmail" />.
        </p>
      </Section>
      <Section title="Privacy requests">
        <p>
          Our Information Officer is <Entity field="informationOfficer" />, at <Entity field="privacyEmail" />. See
          the{' '}
          <Link className="text-primary underline" to="/privacy">
            Privacy Policy
          </Link>
          .
        </p>
      </Section>
      <Section title="A listing, enquiry, application or lease">
        <p>
          Contact the agency (or landlord) that manages the listing; the listing agent can put you in touch. They
          manage that information, as the Privacy Policy explains.
        </p>
        <p>
          Already renting through an agency on Lekaya? Sign in to report maintenance or upload proof of payment.{' '}
          <Link
            className="text-primary underline"
            to={`/login?next=${encodeURIComponent('/workspace/portals/tenant')}`}
          >
            Sign in
          </Link>
          .
        </p>
      </Section>
      <Section title="Report content or request a take-down">
        <p>
          To report a listing, photo or other content you believe is unlawful or infringes your rights, email{' '}
          <Entity field="supportEmail" />. Please include:
        </p>
        <List
          items={[
            'Your name and contact details',
            'The exact listing, photo, or content and its URL',
            'Why you believe the content is unlawful or infringes your rights',
            'A good-faith statement that the information in your notice is accurate',
          ]}
        />
      </Section>
      <Section title="List with us">
        <p>
          Landlords can{' '}
          <Link className="text-primary underline" to={LIST_WITH_US_PATH}>
            create an account
          </Link>{' '}
          and list their own properties. Agencies, email <Entity field="supportEmail" />.
        </p>
      </Section>
    </article>
  )
}
