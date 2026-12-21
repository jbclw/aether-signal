import { describe, expect, it } from 'vitest'
import { renderMarkdown } from './markdown'

describe('renderMarkdown', () => {
  it('renders headings, lists, bold and inline code', () => {
    const html = renderMarkdown('# Title\n- **bold** item\n- `code`\n\nParagraph')
    expect(html).toContain('<h1>Title</h1>')
    expect(html).toContain('<ul><li><strong>bold</strong> item</li><li><code>code</code></li></ul>')
    expect(html).toContain('<p>Paragraph</p>')
  })

  it('escapes raw HTML to prevent XSS', () => {
    const html = renderMarkdown('<script>alert(1)</script>')
    expect(html).not.toContain('<script>')
    expect(html).toContain('&lt;script&gt;')
  })

  it('renders fenced code blocks and safe http links', () => {
    const html = renderMarkdown('```\n<b>raw</b>\n```\n[site](https://example.com)')
    expect(html).toContain('<pre><code>&lt;b&gt;raw&lt;/b&gt;</code></pre>')
    expect(html).toContain('<a href="https://example.com" target="_blank" rel="noopener noreferrer">site</a>')
  })

  it('does not link javascript URLs', () => {
    const html = renderMarkdown('[x](javascript:alert(1))')
    expect(html).not.toContain('href="javascript')
  })
})
