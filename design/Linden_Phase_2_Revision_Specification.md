# The Linden Bookshop — Phase 2 final revision specification

**Course:** Find their next great read  
**Baseline:** implemented and tested Phase 1 (linden-course-phase1.zip).  
**Purpose:** final visual, UX and instructional-copy polish before developing and integrating the two companion documents.  
**Implementation owner:** Claude Code. This is the approved design specification, not replacement source code.

## 0. Scope and handoff

Implement on the existing Phase 1 course, preserving the five-step sequence, scenario, all branch logic, note capture, book exploration requirement, feedback content, completion and navigation logic, reset and session behavior. Do not rebuild the course or add a second scenario, scored recommendation-delivery task, new assessment, or separate sixth screen. The learner's objective remains asking effective questions, listening for preferences, and choosing an appropriate book. The spoken recommendation is a model, not an additional decision.

The user has tested Phase 1 and approved its substance. Only change copy specifically identified below. All design choices below supersede conflicting earlier design notes or mockups: in particular, **cream masthead, compact Linden wordmark, model recommendation at the end of Step 4 (not the summary), no oversized cascading typography, no old brand lockup**. Keep existing Alex portrait and all four book cover artworks.

### Included assets

The photos are original PNGs; copy into the project as needed and create sensible optimized WebP/JPEG derivatives locally. Do not stretch or introduce blur. Keep originals in source assets or a design folder. Responsive crop guidance below is more important than forcing a single fixed display size.

| Handoff file | Use | Original dimensions |
|---|---|---|
| photos/linden-welcome.png | Welcome, right-hand hero | 1086 × 1448 |
| photos/linden-conversation.png | Conversation scene panorama | 1937 × 812 |
| photos/linden-summary.png | Summary workplace transfer photo | 1536 × 1024 |
| brand/linden-compact.svg | Primary course masthead, desktop and mobile | vector |
| brand/linden-full.svg | Full brand for future guides | vector |
| brand/linden-favicon.svg | Favicon | vector |
| brand/*.png | Transparent raster versions for documents/fallbacks | see brand/README.md |

See brand/README.md for logo placement details. Optimize assets without upscaling unnecessarily; use responsive image layout and appropriate intrinsic dimensions. The welcome and conversation photographs are deliberately separate.

## 1. Global visual design, header and footer

### Design direction
Refined, modern independent-bookshop editorial aesthetic. Maintain the existing palette (canvas #F5F0E6, paper #FFFCF6, forest #29483D, forest deep #1E362D, ink #302B26, sage, burgundy #803F46 and their existing light supporting tints). Use forest green intentionally on interactive controls, selected tabs, profile headings and model recommendation, not as large decorative blocks everywhere. Maintain readable contrast.

- Use elegant modern **sans-serif type throughout**. Prefer DM Sans for headings and Source Sans 3 for body/UI; locally bundle licensed font files if available, with fallback to the existing sans-serif stack. Use moderate heading weights rather than very heavy titles. If DM Sans cannot be sourced, use a suitable local modern sans-serif, not serif or an external runtime dependency.
- Use sentence case for screen headings, course title and interactive labels (e.g., “Find their next great read”). Keep brand and proper book titles/authors in their proper capitalization. Existing small uppercase eyebrow/category labels are welcome, with restrained letter spacing.
- Remove decorative leading numbers and dashes from screen eyebrows (e.g., PRACTICE instead of 03 — PRACTICE), but don't indiscriminately delete meaningful horizontal section dividers. Keep useful progress numbers.
- Avoid large decorative text, overly wide/ragged text blocks, odd wrapping, excess padding, and redundant italics. Use true round bullets where lists occur.
- Use coherent spacing, rounded corners sparingly, and useful whitespace. Existing photorealistic aesthetic remains; don't introduce illustrations. Icons are functional line icons, not illustrations. Use crisp matching SVG stroke weights and reliable active/inactive colors.
- Interaction instructions should receive consistent visual emphasis: a clearly distinguishable, readable instruction treatment (forest text, medium/semibold weight, optional subtle left rule) near the action. Retain both conversational prompt and action instruction, distinct in purpose. No color-only feedback or interaction states.
- Maintain responsive keyboard operation, visible focus, accessible button names and announcements, sufficient tap targets, and reduced-motion behavior. Avoid clipping, horizontal page scrolling, or controls hidden under navigation.

### Masthead
- Choose the **light cream masthead**, subtle bottom border, not a dark full-width bar. Maintain visual continuity with content.
- Replace current book-and-leaf icon and separate brand text with supplied compact Linden wordmark SVG. Use full brand name “The Linden Bookshop” as alt text. Do not repeat it visually. Keep mark sharp, naturally proportioned, roughly 110–120 px wide desktop and 90–100 px mobile, adjusted if needed.
- Course title remains secondary and may hide on narrow screens as currently implemented. Retain step count, title (where space permits), and segmented progress; clearly distinguish current, completed, upcoming using sufficient contrast and meaningful accessible text.
- Use linden-favicon.svg as browser favicon. No additional icon, tagline or decorative lockup. Keep header compact, not a competing sticky bar.

### Footer
- A single compact row on normal desktop widths: Back, concise gate hint (when applicable), primary Continue/action button. Keep vertical alignment and consistent button placement/height across Steps 2–5.
- Shorten the conversation gate hint to “Complete all four profile categories to continue.” Retain the framework hint “Explore all three steps to continue.” Retain the recommendation hint “Recommend the strongest match for Alex to continue.”
- Allow responsive wrapping/hide supplementary hints only where necessary on small screens, while making gate requirements discoverable (including accessible descriptions).
- Sticky footer must never obscure a response option, feedback, book detail or resource. Reserve appropriate bottom content padding, account for safe areas, and ensure focused/scrolled content is not behind it.

## 2. Step 1 — Welcome

- New portrait-oriented welcome photo, full-bleed within the right-hand column of the hero; use available height and width naturally, no stretching. Left text resides on solid cream for readable contrast. On mobile stack thoughtfully, keep heading and primary action readily accessible, crop image to avoid an excessively tall empty region.
- Remove the overlapping green raster brand-lockup panel completely. New masthead handles branding.
- Use title “Find their next great read” in modern sans-serif, lighter weight and balanced wrapping. Subtitle “The art of a thoughtful book recommendation” in nonitalic text.
- Preserve existing approved intro and learning expectations, but separate into comfortably readable paragraphs; subtly emphasize the central message “A great recommendation starts with a conversation, not a bestseller list.” Do not turn the introduction into a single dense text block.
- Keep “Let’s begin” and existing seat-time indication (about 6 minutes; verify actual revised flow). Preserve existing navigation.

## 3. Step 2 — The art of recommending

Retain three-tab exploration, keyboard accessibility, visited indicators, and Continue gate. Preserve “Select each step to explore the framework.” Replace content exactly as below.

### Layout and styling
- Remove the huge decorative 01/02/03 in panel content; small step numbers on tabs may remain if helpful.
- Selected tab: solid forest-green background with white label and icon, not merely a narrow underline. Make unselected and visited states legible, preserve visited checks. Specifically verify icon contrast in every state (Listen and Match previously appeared invisible in some selected states).
- Use consistent matching line icons: Ask = speech bubble with question mark; Listen = notebook with pen (capturing relevant information; never an ear); Match = book with heart. Reuse the same three icons on the summary screen.
- Main copy uses true bullet markers, not dashes or individual horizontal row lines. Give text more width; present examples in consistent intentional sage-tinted cards, nonitalic. Use example labels with appropriate singular/plural. Aim for balanced panel height; minimize layout jumping on tab changes. On mobile, place example before Next step link.
- No new photos or illustrations on this conceptual framework screen. Let typography, icons, and color blocking do the work.

### Ask

**Heading:** Get to know the reader.

- Start with open-ended questions that invite conversation.
- Explore books, authors or stories the reader has enjoyed in the past.
- Find out what kind of reading experience they're looking for now.
- Avoid making assumptions or recommending a book too soon.

**EXAMPLES**

Opening question: “What's a book you've really enjoyed recently?”

Follow-up question: “What did you particularly like about it?”

### Listen

**Heading:** Identify what matters to the reader.

- Listen for clues about the reader's preferred genre, mood and pacing.
- Identify preferences that could help narrow down your recommendations.
- Pay particular attention to deal-breakers: things the reader specifically wants to avoid.
- Ask follow-up questions when something is unclear.

**EXAMPLE**

“I love fantasy, but I don't want to get invested in a whole series right now. And I really can't read books that involve animal cruelty.”

**What you've learned:**
- Genre: Fantasy
- Series preference: Standalone
- Deal-breaker: Animal cruelty

### Match

**Heading:** Connect the right book to the reader.

- Use the reader's preferences to narrow down possible titles.
- Check for any deal-breakers before recommending a book.
- Explain why the book is a good fit for this particular reader.
- Give the customer room to decide.

**EXAMPLE**

“Since you enjoy fantasy, I think you might like this one. It's a standalone novel, and it avoids the content you mentioned. Would you like to take a look?”

## 4. Step 3 — Behind the counter

### Opening state and layout
- Replace old stretched banner with new panoramic photo. Use a reasonably shallow, full-width crop; preserve meaningful center of scene and do not consume excessive first-viewport height.
- Remove overlapping pill-shaped caption/portrait; keep “Alex approaches the counter.” as a simple unobtrusive caption.
- Keep two-column workspace with sticky reader profile on desktop and Alex portrait in the profile header. Use forest-green profile header with white title and high-contrast progress. Keep category labels, existing note text, and completed state.
- Compact overall spacing so all available choices and navigation are readily visible on typical desktop. Do not force all content into one viewport at the expense of readability.
- Retain both conversation prompts (“How do you respond?” for first decision; “What do you say next?” for later decisions) and use the consistent action instruction: **“Select the most effective response.”** Apply throughout all decision states. Keep the clickable response cards and existing branch/feedback logic.

### Dialogue and coaching states
- Keep natural Alex dialogue in cream bubble and learner speech in forest-green bubble. Remove surrounding quotation marks from ordinary dialogue bubbles and conversational choice text where redundant; do not remove punctuation that is part of the actual speech or quoted examples. Align Alex avatar with top of bubble.
- Reduce excessive vertical gaps; preserve readability and a clear sequence from latest reply to coaching to subsequent choices.
- Keep existing three coaching tones: sage/positive strong response, neutral sand/reasonable response, pale burgundy/premature or weak response. Retain existing qualitative headings, icons and approved explanatory copy. Compact the cards and clearly distinguish coaching from customer speech; not merely right/wrong.
- Strengthen visual relationship between “Added to reader profile” and the updated note. A small icon/label plus note, subtle separation in the feedback card, and existing temporary sage highlight in profile; no additional popup. Preserve note updates even when a less effective question uncovers useful information.
- Scrolling: latest Alex reply, coaching, and new choices should be discoverable in sequence. Avoid jumps past feedback, controls below sticky footer, abrupt layout shifts, and focus targets outside visible content. Preserve Start the conversation over behavior.
- Conversation completion: retain “You now have a clear picture of what Alex is looking for.” without italics; enable Find a book for Alex only when the existing four-category gate is satisfied.

### Embedded active-listening activity (Decision 2)
This is the largest UX enhancement. Preserve the Phase 1 paragraph, selectable phrases, distractors, standard/alternate path, feedback, note mapping and completion conditions. Do not convert it into a drag-and-drop exercise or add a separate page. It remains select phrase → select category.

**Two-stage transition, on first arrival at the task:**
1. Show “Read Alex's response.” above Alex's full natural paragraph. The paragraph initially appears unhighlighted and readable. Do not break it into cards or use a typewriter effect.
2. After a brief automatic transition, replace the stage-one cue with heading **“Capture Alex's preferences”** and the approved instruction immediately above the same paragraph: **“Select a highlighted phrase, then select its category in Alex's reader profile. Leave unrelated details unselected.”** The selectable phrases transition together into their highlighted state, and selection becomes available. Keep the paragraph visible throughout. The transition should be subtle (~1–1.5 seconds total), with no bounce, flash, staged word-by-word reveal, or enforced reading time.
3. Reserve space so the paragraph does not jump vertically as instructions appear. Make the current action clear at each stage. Learner can read further at their own pace. Screen reader users should receive the relevant instruction/state announcement without duplicate or disruptive announcements. Respect prefers-reduced-motion; use immediate state or a non-animated equivalent. Do not replay the intro on every render/selection, revisit of an in-progress activity, or mobile rotation. Ensure genuine restart can reintroduce it.

**Phrase and target states:**
- Available phrase: subtle warm sand highlight with distinct underline/selection affordance; selected phrase: forest green with white text; captured: pale sage with green text and check. Preserve natural wrapping and keep check attached to the last word. Ensure keyboard and touch affordances and readable contrast.
- Eligible category targets become clearly interactive when phrase selected (stronger border/outline than current faint dashes). Only existing eligible, unfinished categories can be selected. Genre/Series preference and already completed or inapplicable categories are disabled, not removed or erroneously actionable.
- Keep immediate contextual feedback close to the task and maintain correct captured profile data. Do not require learner to sort incidental details or fill an extra category. Retain Done taking notes and current helpful feedback if pressed early; gate on required relevant notes for the given path. Continue after successful task as currently designed.

**Fix destination-specific distractor feedback** (small Phase 1 defect):
| Phrase ID/text | If incorrectly placed in Deal-breakers |
|---|---|
| vacation / on vacation last summer | “This tells you when Alex picked up the book, not what they want to avoid.” |
| two-days / finishing it in two days | “How quickly Alex finished the book doesn't indicate what they want to avoid in their next read.” |

Preserve existing Reading experience coaching for those same distractors. Keep other correct/wrong-category coaching unchanged. Neither distractor creates a note. If no eligible destination remains, preserve helpful generic guidance rather than breaking the task.

**Mobile-only inline category selector:**
- On narrow screens, after phrase is selected, show a compact category selector directly below Alex's response, without requiring repeated scrolling to a separate profile panel. Display category labels plus existing notes/status if useful. Eligible categories obvious; disabled categories visibly disabled or omitted from this inline selector if no ambiguity.
- Inline selector calls the same category-placement logic as desktop, updates the same reader profile, same selected/captured state and feedback. No duplicate notes or separate state.
- Keep the full reader profile available as reference below/elsewhere in existing mobile flow; it needn't be a second actionable control during inline selection. Ensure feedback, selector, and Done taking notes are reachable and focus stays in/returns to the relevant interaction. Avoid focus-induced scrolling to the distant profile.
- Desktop continues using the actual sidebar profile as the target; no extra category picker on desktop. On mobile instructions may adapt the reference to “the category below” if needed to match the actual control, while retaining the same select-then-select task. Maintain touch and keyboard access.

## 5. Step 4 — Your recommendation

### Book display and exploration
- Keep bookshelf metaphor, existing covers and existing four titles/blurbs. No new cover artwork. All covers must display at identical 2:3 proportions and dimensions, same bottom baseline on desktop and inside mobile horizontal shelf. Since existing source crops may vary, preserve complete cover artwork and legible title/author text (do not stretch or aggressively crop). Use a consistent image canvas/object-fit or carefully prepared copies: no one book visually taller/shorter. Keep cover baselines aligned independently of title/author/status height.
- Reserve space for two lines of title text; consistent author and Explored/Recommended indicators. Selected-book outline/badge should not shift size or alignment. Keep explored and selected statuses distinguishable, including keyboard focus.
- Main instruction: **“Select each book to explore its description. Then recommend the one that best fits Alex's preferences.”** Keep progress (N of 4 books explored). Remove redundant italic placeholder instruction underneath shelf; retain a clear empty state as necessary without redundant prose.
- Preserve exploration gate (all four books), ability to revisit books, retry logic and current feedback content. Keep profile visible desktop with same new header.
- Mobile: retain horizontal browsing, add subtle “Swipe to explore books” cue and ensure selected book remains visible without inappropriate forced scroll. Keep all four reachable without requiring drag-only access; allow keyboard navigation as appropriate.

### Selected book description and optional details
- Use a refined neutral cream/paper detail card or visually equivalent section. Kicker “SELECTED BOOK”, title, author, readable divider/spacing and jacket copy broken into logical paragraphs for scanning (no wording changes). For Lantern House, split before “With little on-page violence...”. Other blurbs can split at natural sentence boundaries. Nonitalic body text.
- Primary Recommend to Alex / Recommend this one instead button and secondary Book details button aligned; show existing gate hint when recommending is locked. Keep “Select Book details if you need more information.” as subordinate instruction. Preserve Book details content and optional nature; do not require opening.
- Desktop Book details remains an anchored supplementary popover/layer. When opened, apply subtle dimming to the bookshelf and description background behind it (not blur; not a full-page overlay). **Alex's reader profile must remain fully visible, readable, undimmed for comparison.** Popover stays full brightness and clearly foregrounded with soft shadow. Keep existing four data fields, close X, Escape, outside click to dismiss, sensible focus handling/restoration. Ensure popover fits viewport and isn't behind sticky footer. Restore brightness on close. Do not change exploration/recommendation state merely by opening/dismissing details.
- On mobile retain inline expansion without dimming. Make labels and values readable, close control accessible.

### Recommendation feedback states
Retain all four verdicts and exact approved explanatory and comparison copy:
- The Last Witness: Not a good fit.
- The Hollow Crown: Not a good fit.
- Secrets of Ashwood: Close, but not quite (preserve designed near miss).
- The Lantern House: The strongest match.

Visual refinements:
- Use a tinted feedback header (burgundy-pale/neutral sand/sage-pale as appropriate), verdict icon and prominent heading, selected book title and a small cover thumbnail to retain context when scrolled down. Keep existing feedback explanation.
- Comparison table on neutral paper/cream, not one large solid tinted card. Preserve side-by-side “Alex's reader profile” and “This book” and all four rows. Use subdued row separators, readable compact labels, clear hierarchy, and wrap long values naturally.
- Replace ambiguous symbols with consistent accessible match indicators: green check-circle = Match; neutral/amber info = Partial match; burgundy x-circle = Mismatch; gray minus-circle = Not specified. Keep accessible text labels and ensure icons and color communicate status without relying on color alone. Can selectively tint mismatch cell lightly for clarity. Preserve data and distinctions; unspecified is not a mismatch.
- Make “Back to the display” a secondary button (left arrow), not a tiny link. Return to shelf, retain explored and selected states as appropriate; existing retry/completion behavior unchanged.
- Scroll feedback heading into view after recommendation, ensure learner sees verdict and comparison before continuation, keep profile sticky on desktop. Avoid sticky footer overlap. Verify mobile comparison layout remains readable.

### Conclude the scenario here (move model from Step 5)
After **The Lantern House** strongest-match verdict and comparison, present existing dark-green model-recommendation panel with the cover as a natural scenario conclusion. This is not an extra quiz or additional screen; do not show model on wrong/near-miss outcomes. Remove Alex's small portrait from this panel; cover suffices. Keep quote marks (spoken example), remove italics, preserve existing model wording:

**A thoughtful recommendation for Alex**

“Based on what you've told me, I think you might enjoy The Lantern House. It's an atmospheric mystery with richly developed characters and very little violence. It's also a standalone, so you'll get a complete story. Would you like to take a look?”

Keep Continue gate tied to existing successful recommendation, model displayed clearly before the learner moves on. Use “Continue when you're ready.” as final feedback/navigation cue after the model rather than before it if useful. Do not impose a new assessment, additional click or timer. Strong match feedback and model together conclude Alex's scenario. If learner changes recommendation afterward, reflect current outcome correctly, don't leave stale model visible.

## 6. Step 5 — Take it to the floor (standalone summary)

Completely remove large staggered/cascading “Ask. Listen. Match.” typography and duplicate recap. Remove Alex-specific recommendation panel from this screen (now at end of Step 4). Focus on generalizable learning and workplace transfer.

### Proposed final layout
- Eyebrow WRAP-UP, heading “Take it to the floor”, and a subtle Course complete indicator. Retain Start again and Back.
- Two-column recap: left text and three compact icon/label lines, right new summary workplace photograph (bookseller helping a customer). Use the exact new same-framework icons from Step 2.
- Intro: “Every reader is different. Use these three steps to make thoughtful, personalized recommendations.”
- Ask — Get to know the reader.
- Listen — Identify what matters to the reader.
- Match — Connect the right book to the reader.
- **Critical proportion requirement:** text content on left determines the section's height. Image matches the top and bottom of this recap column; no tall portrait forcing excessive whitespace below the text. Landscape/near-square display crop, object-fit cover, maintain both faces and book if possible. Avoid stretching. On mobile stack with compact landscape crop, not excessive image height. Use intentional spacing; next steps follow immediately beneath both columns.
- Next steps section is secondary to recap. Text: “Keep the conversation guide handy and practice your recommendation skills with your manager or an experienced bookseller.” Present two understated resource cards with small suitable line icons and labels; not large competing CTAs:
  - **Bookseller's Conversation Guide** — On-the-job reference.
  - **Guided Practice & Coaching Guide** — Supported workplace practice.
- Companion resources will be created separately after this revision. For now show as clear non-interactive references; do not make broken/fake download links or invent resources. Structure so links can be added in a later pass. No further training/pathway expansion in Phase 2.

## 7. Final implementation and QA check

Implement and verify against Phase 1. Follow existing architecture and repository instructions. Please do not introduce unnecessary dependencies or refactor working logic wholesale.

Before handing back:
- Verify initial screen and all five step headers, footer alignment, typography, capitalization, image crops, natural wrapping and consistency. Check desktop/laptop (including a shorter viewport) and mobile (320/375/390px). Check no sticky navigation overlap or unintended horizontal scrolling.
- Explore all three framework tabs including active/visited states, all new examples, Continue gate, keyboard navigation, mobile content order.
- Exercise all conversational branches: strong, reasonable, premature; weak question discovering deal-breaker; correct note updates and existing resumption/reset behaviors. Check instruction and feedback are readable in every state.
- Test listening standard path and alternate previously-known deal-breaker path; correct and wrong category, both incidental phrases against Reading experience and Deal-breakers when eligible, early Done and completed Done; mobile inline picker and shared profile updates; intro only once per attempt; reduced motion; keyboard and touch; no unintended focus scroll or extra notes.
- Verify all four covers on shelf desktop/mobile (equal dimensions/baseline, consistent labels), all descriptions, exploration progress/gate, book details optional layer (desktop dim only shelf/description, profile unaffected, dismissal/focus; mobile inline), every verdict, retry/back to shelf, correct model visible only after strongest match, Continue gate, summary independent of Alex.
- Review reduced motion, color contrast, keyboard focus order, accessible labels for assets/icons, semantic structure, status announcements, and navigation. Do not claim formal accessibility conformance without testing.
- Verify restart and back/resume states as existing; no gate regressions, no stale selected states or model.
- Return updated course, screenshot set of key desktop/mobile screens (including new listening transition/selection/feedback and alternate path, layer open, strongest-match plus model, summary and header), and concise list of changes/test results. Note any deviations or unresolved defects for review.

**Stop here for Phase 2.** Do not add companion PDF guides or redesign content again. Those are separate deliverables after visual/functional QA.
