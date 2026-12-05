# Guided Practice & Coaching Guide (source)

Editable source for `guides/guided-practice-coaching-guide.pdf`, the coaching guide linked from the course summary.

- `guide.html` holds the content; `guide.css` holds the print layout (US Letter, Open Sans, Linden colours).

## Export

From the repository root (needs Node and Playwright):

```bash
node design/guides/coaching-guide/export.js
```

The export produces a tagged PDF: headings, lists and the quote are tagged, the logo has alt text, the language is English, and headings become bookmarks.
