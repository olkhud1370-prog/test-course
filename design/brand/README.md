# The Linden Bookshop — approved logo assets

Selected identity: option 3 from the approved wordmark concept sheet. The full and compact marks are vector-traced from that design, recolored to the course's existing forest token (#29483D). The favicon is a simplified L-and-leaf monogram derived from the same direction.

| Asset | SVG (preferred for web) | Transparent PNG |
|---|---|---|
| Full wordmark | linden-full.svg | linden-full.png (1600 px wide) |
| Compact wordmark | linden-compact.svg | linden-compact.png (800 px wide) |
| Favicon | linden-favicon.svg | linden-favicon.png (128 × 128 px) |

All SVGs contain paths rather than font-dependent text. PNGs have transparent backgrounds. SVGs are scalable and require no image generation or raster resizing.

## Claude Code implementation notes

- Copy the SVGs into the existing course assets directory. Keep the PNG versions for documents or raster-only applications.
- Replace the current inline book-and-leaf masthead icon and separate brand-name text with the compact wordmark on desktop and mobile. Use an image with alt="The Linden Bookshop" so the full fictional brand name remains accessible. Do not duplicate visual brand text.
- Keep the existing light cream masthead background (#F5F0E6), subtle bottom border, module title (as space allows), and progress UI. Retain the existing responsive navigation behavior; adapt narrow-screen CSS so the compact wordmark never disappears or crowds progress.
- Display the compact SVG at approximately 110–120px wide on desktop and 90–100px on narrow mobile screens, with automatic height. Adjust only as needed for balance or legibility. Do not distort its viewBox, recreate its lettering in CSS, or place it in a colored badge.
- Point the existing favicon link to assets/linden-favicon.svg; use PNG as fallback if desired.
- Remove the old overlapping brand-lockup.jpg from the welcome layout as agreed. It is not needed in the new header.
- Reserve the full wordmark for the companion guides or other placements that have enough room. No tagline is included.
- Verify the 320px mobile viewport, dark green/cream contrast, image sharpness at high DPI, and masthead/progress alignment on all five screens.

These are assets and placement guidance, not changes to the course source. The remaining Phase 2 requirements will be consolidated in the separate implementation specification.
