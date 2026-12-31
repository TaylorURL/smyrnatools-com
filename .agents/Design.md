# Design

Read this before any visual change, so every view looks like one product.

- Style with Tailwind v3 only: no hardcoded hex colour, no raw CSS, no raw palette classes (`bg-white`, `text-gray-500`). The one exception is the sign-in page (`src/views/auth`): it sits on a video, so it keeps its white palette and its own type.
- Use the theme tokens (`bg-bg-primary`, `text-text-primary`, `border-border-light`, `bg-accent`), defined in `tailwind.config.js` and backed by CSS variables in `src/styles/index.css`.
- Dispatch's truck stages have their own colours (`stage-idle`, `stage-loading` and so on). Red there marks only a truck past its time or a plant behind schedule, so no stage is ever red or pink. A row flashes for an idle truck: red if it is over 20 minutes and the plant is behind, yellow (`warning`) if only one of those is so.

## Motion

- Speed goes by the size of what moves: `duration-150` for hovers, focus rings and colour flips, `duration-200` for buttons, badges and dropdowns, `duration-300` for panels, modals, page fades and list reveals.
- Only two curves: `ease-out` for anything entering or leaving, and by default; `ease-in-out` for loops and reversible state, such as theme toggles and tab switches. Overshoot reads as a toy in a console someone works a shift in front of.
- Prefer the named animations in `tailwind.config.js` (`animate-fade-in`, `animate-slide-up`, `animate-pop-in`) over ad-hoc `transition` rules. `@keyframes` live there, never in a CSS file.
- Pair every continuous loop (`animate-pulse-slow`) with `motion-reduce:animate-none`.

## Layout

- A phone is under 768 px everywhere: `max-md:` in classes, `max-width: 767.98px` in CSS, `useIsMobile` in code.
- Page gutter: `px-4 md:px-6` for header, toolbar, table, cards and footer alike. Above the title: `pt-4 md:pt-6`.
- The page scrolls, not a box inside it. Three exceptions: Dispatch's board, Material Logistics' frame, which fills the area to the footer, and a table wider than its page.
- Records fill the width: cards two across from 1024 px, fields as many across as fit at 240 px or more.
- A list's side panel docks from 1800 px at 440 px wide; below that it opens as a popup.

## Elevation

The product is flat. A surface stands apart by a hairline border and a step in background, not a shadow.

- No shadow: section backgrounds, cards, table cards, rows.
- `shadow-raised`: sticky chrome that scrolls over content.
- `shadow-modal`: modals, popovers, dropdown menus, drawers, toasts.
- `shadow-glow`: the halo on a live status dot only.
- Shadows resolve to `--shadow-*` variables in `index.css`; never write one out where it is used.
- Edges: `border-border-light` on cards, `border-border-medium` on controls (inputs, selects, secondary buttons).

## Radius

Pick by what the element is.

- `rounded-full`: avatars, status dots, count bubbles.
- `rounded-[4px]`: inputs, selects, buttons. `rounded-[3px]`: badges.
- `rounded-card` (6 px): cards, table cards, dropdown menus, popovers.
- `rounded-modal` (8 px): modals, dialogs, sheets.

## Focus, hover, active

```jsx
className="transition-colors duration-150 hover:bg-bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary"
```

- Hover: `bg-bg-hover`, `text-text-primary` on a link-like element, or `border-border-medium` on a clickable card. Nothing moves or lifts.
- Active: one step darker (`.btn-*` do it themselves). Nothing scales or bounces.
- Focus: always the ring above. Full-width rows and joined switches clip its offset, so they use `focus-visible:ring-inset` instead.
- Fields: `focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none`.
- Disabled: `disabled:opacity-50 disabled:cursor-not-allowed`, with no hover or active change (`disabled:pointer-events-none` does it).
- Icon-only buttons need an `aria-label` and a target of at least 36 × 36 px (`h-9 w-9`).

## Spacing

Whole 4 px steps, not `gap-1.5` or `p-2.5`. Cards and the grid between them: `p-4`, `gap-4`. Form row: `py-2` or `py-3`, `gap-2`. Modal body: `p-6`, `gap-4` or `gap-6`.

## Typography

IBM Plex, self-hosted from `public/fonts`: `font-heading` (Sans Condensed) for titles and big numbers, `font-sans` (Sans) by default, `font-mono` for plant codes, unit numbers and IDs in a column. Sizes are 12, 13, 14, 15, 20, 26 and 28 px only.

- Titles are `font-heading font-semibold`: page `text-[20px] md:text-[28px] leading-tight`, record `text-[20px] md:text-[26px] leading-tight`, card `text-[15px]`.
- A section heading on a statistics or legal page is `text-[15px] md:text-[20px]`.
- Large metric: `font-heading text-[28px] font-semibold tabular-nums`. Numeric columns take `tabular-nums` too.
- Body: `text-sm text-text-primary`; helper text: `text-sm text-text-secondary`; label: `text-xs font-medium text-text-secondary`.
- Title Case with whole words for column headings, tabs, buttons, menu rows, stat labels and short status labels ("On a Job Site Over 1 Hour"); sentence case for sentences, help text and messages. Never widely spaced capitals.

## Patterns

Reach for these first. Files are in `src/components`.

- Shell: a dark left rail tinted with the user's accent (`sidebarBackground(accent)` in `NavigationSidebar.jsx`), grouped into Tools, Materials, Fleet, People and Admin with every page listed and no folding groups, beside a `bg-bg-secondary` page. The active item takes `bg-white/[0.11] text-white`: no edge bar, check mark or icon tile. A long menu scrolls with the slim bar in `RAIL_SCROLL`, never the browser's own.
- Menus, pickers and sub-navs: plain rows; the selected one takes `bg-bg-tertiary` and medium weight. No check, coloured edge, accent tint or icon tile.
- Switchers (`layout/Switcher.jsx`): joined buttons in one `border-border-medium` outline, the chosen one marked the same way. No accent-filled pill.
- On and off: `layout/Toggle.jsx`, `size="small"` in menus.
- Cards: `rounded-card border border-border-light bg-bg-primary p-4`, no coloured edge, in columns that fill the width (`repeat(auto-fill,minmax(...))`).
- Tables: a sticky `<thead>` in the same `<table>` as the rows. Cells `py-2 text-[13px]` with `px-2` in the list tables and `px-3` elsewhere, headings the same padding in the label style. Three things in a cell are 12 px: a VIN in the list tables; a value, status or date in a statistics table whose card is under 400 px wide; and a grey second line or note in any cell. A table that fits scrolls with the page. A wider one scrolls in its own box, no taller than the window, so headings and the sideways bar stay in view, with the column that names the record fixed. No column is dropped or cut off. Dispatch keeps its own density. Its Full Screen scales the whole board to the screen: nothing scrolls, and no truck waits behind a More button.
- Fleet and people lists show cards on a phone, whatever view was picked on a desktop.
- Empty state (`layout/EmptyState.jsx`): a plain icon, a 20 px title, one line, at most one `.btn-primary`.
- Loading: bars fade in place, with the gutters and row heights of what replaces them.
- Dialogs (`dialogs/Dialog.jsx`, always): a line of context above a 20 px title with no icon tile, a close button, an optional search and filter strip, a scrolling body, then Cancel and the main action at the bottom right. Lists use ruled rows, the selected one shaded.
- Page header (`layout/PageHeader.jsx`, every page except records): title, a line of meta, actions on the right, then tabs.
- Tabs (`layout/TabButton.jsx`): a 2 px `text-primary` bar under the active one, no pill.
- Buttons: `.btn-secondary` (bordered), `.btn-primary` (accent fill) and `.btn-danger`, 36 px tall, and no other kind. One primary per view.
- KPI strip (`StatGroup` in `layout/Panel.jsx`): hairline-ruled cells, label above a condensed number, no icons.
- Records: Back link, title, actions, tabs, then cards. Save is primary, Delete is danger.
- Counts (`badges/CountBubble.jsx`): a solid bubble, never a grey tag.

## Inputs

- Match the surface: a select in a card uses `bg-bg-primary`, in a modal `bg-bg-secondary`.
- Calendar popovers: `bg-bg-secondary border-border-light shadow-modal rounded-card`.
- Time inputs accept "8", "8a", "830" and "8:30 PM", and take 12 or 24 hours from the user's preference, not the locale.
- Tooltips: `bg-text-primary text-bg-primary text-xs px-2 py-1 rounded-[4px]`, no shadow, fading in after 80 ms.
- Selects drop the native chevron (`appearance-none`) for an SVG one that reads in both themes.
- Detail-view forms take their classes from `src/constants/sections/DetailFormConstants.js`.

## Two-theme test

Before calling a visual change done, check in both that text has at least 4.5:1 contrast and that shadows and borders still show.
