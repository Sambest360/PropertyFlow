import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/**
 * LK-1: fonts are self-hosted from @fontsource; the page makes no requests to
 * fonts.googleapis.com or fonts.gstatic.com.
 */
describe('LK-1: self-hosted fonts', () => {
  it('index.html has no Google Fonts links', () => {
    const html = readFileSync('index.html', 'utf8')
    expect(html).not.toMatch(/fonts\.googleapis\.com|fonts\.gstatic\.com/)
  })

  it('main.tsx imports the exact weights the app used (Outfit 400/600/700, Source Serif 4 600)', () => {
    const main = readFileSync('src/main.tsx', 'utf8')
    for (const css of [
      '@fontsource/outfit/400.css',
      '@fontsource/outfit/600.css',
      '@fontsource/outfit/700.css',
      '@fontsource/source-serif-4/600.css',
    ]) {
      expect(main, css).toContain(`import '${css}'`)
    }
    expect(main).not.toMatch(/@fontsource-variable|italic/)
  })
})
