# PESU Food Court — Interface System

## Direction
Warm night-market canteen, palette "Ember" (user's pick 2026-11-17, replaced the original plum): warm charcoal room, slightly lighter stalls, burnt-orange action, saffron accents. Token names are roles kept from the original palette (`purple` = canvas etc.); values are RGB-channel CSS vars `--c-<name>` in `app/globals.css`. Never add hues beyond `ready`/`danger` status tints.

Student focal point per screen: home → vendor cards; menu → Add buttons + cart bar; order → the **token number**.

## Tokens (tailwind.config.js)
- Colors: purple #15110E (canvas) · burgundy #241D18 (surface; hover burgundy-hover #2E251F) · dark-pink #A64010 (primary fill, cream text 5.4:1 — never as text on canvas) · white #F7EDE2 (text) · pink #F0B07A (secondary text, borders, focus ring) · pure-white #FFF (hero numbers) · ready #8FD694 · danger #F59A8C
- Button hover = `hover:brightness-110` (no hard-coded hover hexes)
- Text opacity tiers: white → pink/80 → pink/70 → white/50
- Type: Poppins 400/500/600, 1.25 scale: caption 12 · meta 14 · body 16 · h3 20 · h2 25 · h1 31 · token clamp(48–76px)
- Numbers: `.tabular` everywhere money/tokens/counts appear
- Breakpoints: `sm` = max 930 (legacy, phone+tablet), `tab` = 600–930 (iPad 2-col), `md` ≥ 931 (desktop 3–4 col)
- Depth: surface shift only + `.ring-hair` (inset 1px white/7%). No drop shadows except the floating cart bar.
- Radius: pill (buttons, chips) · 2xl cards · 3xl token ticket/dialog
- Spacing base 4px; page gutter 16px phone / 32px desktop; max-w-6xl

## Components (app/components/ui)
- `PrimaryButton` / `pillClass()` — 48px min h, rounded-full, dark-pink, 16/500, active scale .97. Use `pillClass()` on `<Link>` (never nest button in a).
- `IconButton` 44px circle, hover white/10
- `UnderlineInput` — label above, pink bottom rule, error turns rule + text `danger`
- `OtpInput` — 6 burgundy boxes (4:5, rounded-xl) drawn over ONE invisible real input (keeps SMS autofill/paste/a11y). Active box ring-2 pink + blinking caret, filled ring pink/40, error ring danger + shake. Login auto-submits on the 6th digit; number shown as a tappable chip (Pencil) to change it.
- `QtyStepper` — dark-pink pill, 44px buttons
- `TokenTicket` (signature) — burgundy ticket, `.ticket-perf` row with page-color notches + dashed tear; `lg` (order page) & `sm` (lists)
- `StatusRail` — 3 bars Confirmed/Preparing/Ready; current pulses, ready turns `ready`
- `Card`, `Skeleton`, `EmptyState`

## Patterns
- Phone: sticky bottom cart bar (dark-pink pill, pb-safe). Desktop: sticky side cart 22rem.
- Back links: pink meta text with ArrowLeft, 44px tall, -ml-2.
- Section labels: caption, uppercase, tracking .14em, pink/70.
- Motion: 150ms ease-out press; `animate-rise` 240ms entry with 40ms stagger; reduced-motion respected globally.

## Staff consoles (vendor + admin)
- Same palette/type. Header: logo · title/subtitle · controls · logout, then `ConsoleNav` tab row (underline = current, count badge).
- Vendor queue = the counter rail: 3 columns New / Preparing / Ready (oldest first). Phone (<600, `phone:`) shows one column via segmented tabs; `tabup:` shows all 3.
- `VendorOrderCard`: token h1 nowrap + age (pink pulse when <60s old) · items body size with pink `2×` · payment line (danger "Collect ₹" if unpaid) · ONE 56px action. Preparing→"Mark ready" uses `variant='ready'`.
- Hand over = one tap on the Ready card, then a 5 s Undo toast (request is delayed until Undo expires). No pickup code. Card shows `student_label` "Student ··210" for an optional check.
- New-order alert: sound on by default; banner "Tap anywhere to enable…" when audio is blocked; repeating chime + flashing tab title until the queue is touched.
- Destructive confirms: `Dialog` + `PrimaryButton variant='danger'` + ghost "Keep it".
- `PrimaryButton` variants: solid · ghost · ready · danger; `fit` = content width (never `w-auto` className — `w-full` wins).
- `Switch` (44px hit, ready tone for open/closed), `Select` (native), `StatusChip` (status → color map).
- Breakpoints added: `narrow` ≤419 · `phone` ≤599 · `tabup` ≥600. Arbitrary `min-[]/max-[]` variants DON'T work here (object screens).
