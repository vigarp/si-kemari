import { describe, expect, it } from 'vitest'
import { decodeHtmlEntities, stripHtmlToPlainText } from '#shared/utils/html-text'

describe('shared/utils/html-text', () => {
  it('decodes common HTML entities', () => {
    expect(decodeHtmlEntities('A &amp; B &lt;C&gt; &quot;D&quot; &#39;E&#39;&nbsp;F')).toBe(
      'A & B <C> "D" \'E\' F',
    )
  })

  it('strips HTML tags safely and preserves line breaks', () => {
    expect(stripHtmlToPlainText('<p>Halo<br/><strong>Dunia</strong></p><p>Baris 2</p>')).toBe(
      'Halo\nDunia\nBaris 2',
    )
    expect(stripHtmlToPlainText(null)).toBe('')
    expect(stripHtmlToPlainText('')).toBe('')
  })
})
