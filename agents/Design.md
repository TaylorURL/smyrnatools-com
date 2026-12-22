# Design

Read this before any visual change, so every view (fleet, people, plants, admin) looks like one product in both themes.

- Style with Tailwind v3 only. Never hardcode a hex colour and never write raw CSS. The sign-in page (`src/views/auth`) is the one exception: it sits on a video, so it keeps its white palette and its own type.
- Use the theme tokens (`bg-bg-primary`, `text-text-primary`, `border-border-light`, `bg-accent`). They are defined in `tailwind.config.js` and backed by CSS variables in `src/styles/index.css`.

## Motion

Pick the speed by the size of what moves:

- `duration-150`: tiny state changes such as hovers, focus rings and colour flips.
- `duration-200`: small elements such as buttons, badges, pills and dropdowns.
- `duration-300`: panels, modals, page-level fades and list reveals.

Pick the curve by the kind of motion:

- `ease-out`: anything entering or leaving; the default for state.
- `ease-in-out`: loops and reversible state, such as theme toggles and tab switches.

Use only these two curves. A control that overshoots its resting place reads as a toy in a console someone works a shift in front of.

- Prefer the named animations in `tailwind.config.js` (`animate-fade-in`, `animate-fade-in-fast`, `animate-fade-slide-in`, `animate-slide-up`, `animate-pop-in`, `animate-msg-in`) over ad-hoc `transition` rules.
- Never write `@keyframes` in a CSS file; they live in `tailwind.config.js`.
- Pair every continuous loop (`animate-pulse-slow`, `animate-fuse-shimmer`) with `motion-reduce:animate-none`.

## Layout

- A phone is under 768 px everywhere: `max-md:` in classes, `max-width: 767.98px` in CSS, `useIsMobile` in code.
- Page gutter: `px-4 md:px-6` for the header, toolbar, table, cards and footer alike, so everything starts at one left edge. Above the title: `pt-4 md:pt-6`.
- The page scrolls, not a box inside it. Dispatch is the exception: its board scrolls inside itself.
- Records fill the width. Their cards sit two across from 1024 px, and fields sit as many across as fit at 240 px or more.
- A list's side panel docks from 1800 px at 440 px wide; below that it opens as a popup.

## Elevation

The product is flat. A surface stands apart from the one behind it by a hairline border and a step in background, not a shadow.

- Flat (no shadow): section backgrounds, cards, table cards, rows.
- `shadow-card`: a card on a busy surface that needs a lift.
- `shadow-raised`: sticky chrome that scrolls over content.
- `shadow-modal`: modals, popovers, dropdown menus, drawers, toasts.
- `shadow-glow` is the halo on a live status dot, not a level.

Every shadow resolves to a `--shadow-*` variable in `index.css`; never write one out where it is used.

- Cards never lift on hover. A clickable row answers with `hover:bg-bg-hover`, a card with `hover:border-border-medium`, and nothing moves.
- Use `border border-border-light` for a card's edge and `border-border-medium` for controls (inputs, selects, secondary buttons).

## Radius

Corners only keep edges from looking sharp.

- `rounded-full`: avatars, status dots, count bubbles.
- `rounded-[4px]`: inputs, selects, buttons; badges use `rounded-[3px]`.
- `rounded-card` (6 px): cards, table cards, dropdown menus, popovers.
- `rounded-modal` (8 px): modals, dialogs, sheets.

Pick by what the element is: a button in a card is `rounded-[4px]`, the card `rounded-card`.

## Focus, hover, active

Every interactive element must read in both themes:

```jsx
className="transition-colors duration-150 hover:bg-bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary"
```

- Hover: background to `bg-bg-hover`, or text to `text-text-primary` on a link-like element. Never a raw colour like `hover:bg-gray-100`.
- Active: one step darker (`.btn-*` do it themselves). Nothing scales or bounces.
- Focus-visible: always a 2 px `ring-accent` with `ring-offset-2 ring-offset-bg-primary`. Full-width rows and joined switches clip an offset ring, so they use `focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent`.
- Fields: `focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none`.
- Disabled: `disabled:opacity-50 disabled:cursor-not-allowed`, and drop hover and active classes (`disabled:pointer-events-none` does it).
- Icon-only buttons need an `aria-label` and a hit target of at least 36 × 36 px (`h-9 w-9`).

## Spacing

Stay on Tailwind's whole 4 px steps, never `gap-1.5` or `p-2.5`.

- Card body and the grid between cards: `p-4`, `gap-4`.
- Form row: `py-2` or `py-3`, gap `gap-2`.
- Dense list row: `py-2 px-3`, gap `gap-2`.
- Modal body: `p-6`, gap `gap-4` or `gap-6`.

## Typography

Three IBM Plex families, self-hosted from `public/fonts`: `font-heading` (Plex Sans Condensed) for page titles, card titles and big numbers; `font-body` (Plex Sans, the default); `font-mono` (Plex Mono) for plant codes, unit numbers and IDs in a column.

Sizes are 12, 13, 14, 15, 20, 26 and 28 px, nothing between.

- Page heading: `font-heading text-[20px] md:text-[28px] font-semibold leading-tight text-text-primary`.
- Detail record title: `font-heading text-[20px] md:text-[26px] font-semibold leading-tight`.
- Card title: `font-heading text-[15px] font-semibold text-text-primary`.
- Body: `text-sm text-text-primary`; tables use `text-[13px]`.
- Secondary or helper text: `text-sm text-text-secondary`.
- Large metric: `font-heading text-[28px] font-semibold tabular-nums`.
- Label: `text-xs font-medium text-text-secondary`.

- Never set labels, column headings, tabs or buttons in widely spaced capitals. Titles are in Title Case with whole words: column headings, tabs, buttons, menu rows, stat labels and short status labels ("Average Stay", "On a Job Site Over 1 Hour", "On Schedule"). Sentences, help text and messages are in sentence case.
- Put `tabular-nums` on every numeric column.

## Patterns

Reach for these before inventing a new shape.

- Shell: a dark left rail tinted with the user's accent (`sidebarBackground(accent)` in `NavigationSidebar.jsx`), grouped into Fleet, People and Admin. The page sits on `bg-bg-secondary`.
- Active nav item: a lighter fill (`bg-white/[0.11] text-white`). No edge bar, check mark or icon tile.
- Menus, pickers and sub-navs: plain rows; the selected row takes `bg-bg-tertiary` and medium weight. No check, coloured edge stripe, accent tint or icon in a rounded square.
- Switchers: `components/layout/Switcher.jsx`: joined buttons in one `border-border-medium` outline; the chosen one is pressed in (`bg-bg-tertiary`, medium weight). No accent-filled pill.
- On and off: `components/layout/Toggle.jsx`, with `size="small"` in menus.
- Cards: `rounded-card border border-border-light bg-bg-primary p-4`, no coloured edge, in columns that fill the width (`repeat(auto-fill,minmax(...))`).
- Tables: headings are a sticky `<thead>` in the same `<table>` as the rows. Cells `px-3 py-2 text-[13px]`, headings `px-3 py-2 text-xs font-medium text-text-secondary`. A table wider than its card scrolls sideways inside it with the first column fixed; no column is dropped or cut off. Dispatch keeps its own density.
- Lists on a phone: fleet and people show cards, whatever view was picked on a desktop.
- Empty state: `components/layout/EmptyState.jsx`: a plain icon, a 20 px title, one line and at most one `.btn-primary`.
- Loading: bars fade in place (opacity only), with the gutters and row heights of what replaces them.
- Dialogs: every dialog uses `components/dialogs/Dialog.jsx`: a line of context above a 20 px `font-heading` title, a close button, an optional search and filter strip, a scrolling body, and Cancel then the main action at the bottom right. No icon tile beside the title. Lists in a dialog use ruled rows with the selected row shaded.
- Page header: `components/layout/PageHeader.jsx` on every page except records: title, a line of meta, actions on the right, then underline tabs.
- Tabs: underline tabs (`components/layout/TabButton.jsx`), a 2 px bar under the active tab in `text-primary`, no pill.
- Buttons: `.btn-secondary` (bordered), `.btn-primary` (accent fill) and `.btn-danger`, all 36 px tall, and no other kind. One primary per view.
- KPI strip: `StatGroup` in `components/layout/Panel.jsx`: hairline-ruled cells, label above a condensed number, no icon per stat.
- Detail views: Back link, title, actions, underline tabs, then cards. Save is primary, Delete is danger.
- Counts: `components/badges/CountBubble.jsx`, a solid bubble, never a grey tag.

## Inputs

Dropdowns, selects, comboboxes, autocomplete, search bars, tooltips, hover messages, date pickers and time inputs share one contract:

- Match the surface: a select in a card uses `bg-bg-primary`, in a modal `bg-bg-secondary`. It must invert cleanly in both themes.
- Calendar popovers: `bg-bg-secondary border-border-light shadow-modal rounded-card`.
- Time inputs accept "8", "8a", "830" and "8:30 PM", and take 12 or 24 hours from the user's preference, not the locale.
- Tooltips: `bg-text-primary text-bg-primary text-xs px-2 py-1 rounded-md shadow-sm` with `animate-fade-in-fast` and an 80 ms delay.
- Strip the native `<select>` chevron with `appearance-none` and redraw it as an inline SVG on `currentColor`, so it follows the text colour in both themes.
- Detail-view forms take their class string from `src/constants/sections/DetailFormConstants.js`.

## Two-theme test

Before calling a visual change done, check that light-theme text has at least 4.5:1 contrast with its background, and that dark-theme shadows still read and borders stay visible. A change that uses raw palette classes (`bg-white`, `bg-gray-100`, `text-gray-500`) fails; use the semantic tokens (`bg-bg-primary`, `text-text-secondary`).
