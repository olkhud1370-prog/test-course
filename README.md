# Find their next great read

A short (about 7 minute) HTML5 microlearning experience for new booksellers at **The Linden Bookshop**, a fictional independent bookstore.

**Learning objective:** Given a customer seeking a book recommendation, use open-ended questions and customer preferences to identify and recommend a suitable book.

## What's inside

| File | Purpose |
| --- | --- |
| `index.html` | Page structure and all five screens |
| `styles.css` | Design tokens (palette, type, spacing), layout grid, components, motion, and responsive rules |
| `script.js` | Navigation, learner state, conversation branching, the listening tasks, reader profile, book exploration and details, and the line icon set |
| `fonts/` | DM Sans (headings) and Source Sans 3 (body), both variable WOFF2 (Latin) with their SIL Open Font Licenses (`OFL.txt`). Lora is also stored here but is not used by the course. |
| `CLAUDE.md` | Project and development standards |
| `assets/` | Linden wordmark and favicon (SVG), Alex portrait, the four book covers, and `photos/` (optimized WebP and JPEG versions of the three Phase 2 photographs at two sizes each) |
| `design/design-system.md` | Visual design system (tokens, type, layout, screen direction) |
| `design/Linden_Phase_2_Revision_Specification.md` | Approved Phase 2 revision specification |
| `design/source-photos/`, `design/brand/` | Full-size original photographs and brand files (SVG and PNG). Not loaded by the course. |
| `design/archive/` | Phase 1 assets replaced in Phase 2 (old logo, brand lockup, bookshop photo) |
| `design/brand-board.png` | Brand board, the visual reference for the design system (not used in the course itself) |
| `design/CLAUDE-RESTYLE-PROMPT.txt` | Brief for the visual redesign |
| `review/` | Phase 2 screenshots for design review: desktop (1440 × 900), short laptop (1366 × 680), phone (390 × 844) and 320px |

There is no build step and no external dependency. Fonts, photography, and book covers are all stored in the project, so the course works offline.

### Screens

1. **Welcome**: course title and introduction on the left, a full-height bookshop photograph on the right (stacked on phones).
2. **The art of recommending**: the Ask, Listen, Match framework, presented as keyboard-accessible tabs, each with guidance and a worked example. Learners view all three steps before continuing.
3. **Behind the counter**: a branching conversation with Alex, set in the shop. Each decision has one strongest question; weaker choices get coaching and can be retried. After each strong question, and after Alex objects to the crime thriller, learners take notes themselves: they select highlighted phrases in Alex's reply and place each in the right category of Alex's reader profile (Genre, Reading experience, Deal-breakers, Series preference), leaving unrelated details unselected. Nothing is added to the profile automatically. Each task shows Alex's reply and the coaching for the choice first. After a pause to read (about 4 seconds the first time, 3 after that), the coaching gives way to the instruction and the highlights sweep in. The first task uses the full instruction; later tasks a short reminder. On phones, a category picker appears below the instruction. Learners continue once all four categories are complete.
4. **Your recommendation**: four books on a curated display. Learners open each book's description (all four are required before recommending), can check an optional **Book details** layer, then recommend a book and see how it compares with Alex's reader profile. They can reconsider until they choose the strongest match, which concludes with a model recommendation for Alex and Alex's reaction.
5. **Take it to the floor**: a course-complete summary of the three steps, next steps with two on-the-job resources, a closing good-luck line, and a restart option.

## Preview locally

**Option 1: open the file.** Double-click `index.html`. Everything works directly from the file system.

**Option 2: run a local server** (closer to how it behaves when hosted):

```bash
python3 -m http.server 8000
```

Then visit http://localhost:8000.

## Publish

### GitHub Pages

1. Push the files to your repository's default branch (or merge this branch into it).
2. In the repository on GitHub, go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select the branch, and set the folder to `/ (root)`.
4. Save. The site appears at `https://<username>.github.io/<repository>/` within a minute or two.

### Netlify

- **Drag and drop:** sign in at app.netlify.com, open **Sites**, and drop the project folder onto the deploy area.
- **From Git:** choose **Add new site → Import an existing project**, connect the repository, leave the build command empty, and set the publish directory to `/`.

All paths are relative, so the course works from any subfolder or domain.

## Accessibility and behavior notes

- Full keyboard support, with a skip link, visible focus states, and arrow-key navigation between tabs.
- Focus moves to each new screen heading, to each new conversation exchange, and to recommendation feedback, so screen reader users hear new content.
- Animations are turned off when the learner's system requests reduced motion. The first listening task keeps the same two stages (read, then capture) without the fade.
- Back and Continue sit in the same bar at the bottom of every screen. Continue explains what is needed when a step is not yet complete.
- Responsive from 320px phones to wide desktops. On narrower screens the reader profile moves above the activity, and the book display becomes a swipeable shelf.
- The listening tasks work by selection alone (mouse, touch, or keyboard: Enter or Space selects, Escape clears a selection). Dragging is not used.
- The Book details layer opens with its button and closes with its close button, Escape, or a click outside it. On wider screens the shelf and description dim behind it (the reader profile stays clear); on phones the details appear inline. Focus returns to the button.
- Learner progress is saved in `sessionStorage` (conversation choices, listening notes, books explored, recommendation), so a page refresh keeps the learner's place. Closing the tab, or selecting **Start again**, clears it. Progress saved by an earlier version of the course is ignored rather than converted.
- On wider screens, the reader profile lines up with the open listening task.

## Not included

- There is no SCORM or xAPI tracking. The course is a standalone static site. Completion tracking for an LMS would need a wrapper, which could be added later.
