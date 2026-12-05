# Bookseller’s Conversation Guide (source)

Editable source for `guides/booksellers-conversation-guide.pdf`, the on-the-job reference linked from the course summary.

- `guide.html` holds the content; `guide.css` holds the print layout (US Letter, Open Sans, Linden colours).
- The icons are inline SVGs traced from the original design.

## Export

From the repository root (needs Node and Playwright):

```bash
node design/guides/conversation-guide/export.js
```

The export produces a tagged PDF: headings, lists and the quote are tagged, the logo has alt text, the language is English, and headings become bookmarks.
