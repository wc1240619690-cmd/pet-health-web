---
name: 毛孩健康守护
description: A warm, precise pet health management SPA — medical-grade tracking wrapped in soft coral and glass.
colors:
  warm-coral: "#FF7B5C"
  warm-coral-light: "#FF9E87"
  warm-coral-deep: "#E0654A"
  cat-pink: "#F5A0B5"
  dog-gold: "#F0B45A"
  success-green: "#4CD964"
  warning-amber: "#FFA033"
  danger-red: "#FF5252"
  info-blue: "#64B5F6"
  paper-cream: "#F5F1EE"
  paper-warm: "#FAF7F5"
  surface-white: "#FFFFFF"
  surface-glass: "rgba(255, 255, 255, 0.72)"
  ink-primary: "#1D1D1F"
  ink-secondary: "#6E6E73"
  ink-tertiary: "#8E8E93"
  ink-placeholder: "#B0B0B8"
typography:
  display:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Display, PingFang SC, Microsoft YaHei, sans-serif"
    fontWeight: 700
  headline:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Display, PingFang SC, Microsoft YaHei, sans-serif"
    fontWeight: 600
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Text, PingFang SC, Microsoft YaHei, sans-serif"
    fontWeight: 600
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Text, PingFang SC, Microsoft YaHei, sans-serif"
    fontSize: "clamp(0.9375rem, 0.9rem + 0.15vw, 1rem)"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Text, PingFang SC, Microsoft YaHei, sans-serif"
    fontSize: "clamp(0.6875rem, 0.65rem + 0.15vw, 0.75rem)"
    fontWeight: 500
rounded:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "20px"
  xl: "24px"
  2xl: "32px"
  full: "9999px"
spacing:
  content-padding: "clamp(12px, 3vw, 20px)"
  card-gap: "clamp(12px, 2.5vw, 18px)"
  card-padding: "clamp(16px, 3vw, 24px)"
components:
  button-primary:
    backgroundColor: "{colors.warm-coral}"
    textColor: "{colors.surface-white}"
    rounded: "{rounded.full}"
    padding: "clamp(14px, 2.5vw, 16px) clamp(20px, 3vw, 28px)"
  button-primary-hover:
    backgroundColor: "{colors.warm-coral}"
  card:
    backgroundColor: "{colors.surface-glass}"
    rounded: "{rounded.xl}"
    padding: "{spacing.card-padding}"
  tab-bar-item:
    textColor: "{colors.warm-coral}"
---

# Design System: 毛孩健康守护

## 1. Overview

**Creative North Star: "The Compassionate Chart"**

A vet's handwritten notes, rendered digital. Every screen carries two truths simultaneously: the data is precise and trustworthy (like a medical chart), and the experience is warm and personal (like a doctor who knows your pet by name). The interface does not perform or decorate — it supports. Numbers are sharp; the container around them is soft.

The system pairs a single warm coral accent against restrained cream-toned neutrals, with frosted-glass surfaces creating gentle depth without visual weight. Typography follows Apple's humanist system stack — SF Pro for display hierarchy, PingFang SC for Chinese readability — with generous fluid scaling that works from phone to desktop without breakpoints. Motion is minimal and forgiving: spring-curve scale responses on press, soft page transitions, and an explicit reduced-motion fallback that disables all animation.

This system explicitly rejects gamification (no badges, streaks, or points), cold clinical UI (no hospital-white, no sterile data tables), and social features. The relationship is between owner, pet, and the app — nothing else.

**Key Characteristics:**
- Single-accent warmth: one coral carries the entire emotional load against restrained neutrals
- Functional glass: backdrop-filter blur separates persistent chrome from scrollable content — never decorative
- Fluid scale: clamp()-based typography and spacing eliminate breakpoint dependencies
- Soft feedback: spring-curve interactions reassure without demanding attention
- Progressive depth: everyday tracking is one-tap simple; medical detail is accessible but never in the way

## 2. Colors

A restrained warm palette built around a single coral accent. The warmth is atmospheric — a subtle undertone in the background that softens clinical data without becoming a design statement. Coral carries the full accent load at ≤15% surface coverage per screen.

### Primary
- **Warm Coral** (#FF7B5C): The sole accent. Used on the header icon gradient, primary buttons, active tab indicators, card title icons, and selected-state borders. Its glow variant (`rgba(255, 123, 92, 0.25)` / `0 0 0 3px`) appears on input focus rings and selected option halos.
- **Coral Light** (#FF9E87): Gradient start for primary buttons and the header icon background. Never used as a flat fill — always paired with Warm Coral in a 135° gradient.
- **Coral Deep** (#E0654A): Reserved for the tag text color on diet recommendation chips and selected-item labels. Provides accessible contrast on tinted coral backgrounds.

### Semantic
- **Cat Pink** (#F5A0B5): Cat-type indicators — avatar gradient, type badge, radio card selection, and the cat-themed range slider thumb. Carries a tinted background (`rgba(245, 160, 181, 0.12)`) for cat-specific chips and cards.
- **Dog Gold** (#F0B45A): Dog-type indicators — avatar gradient, type badge, radio card selection, and the dog-themed range slider thumb. Carries a tinted background (`rgba(240, 180, 90, 0.12)`) for dog-specific chips and cards.
- **Success Green** (#4CD964): Completed status dots, success toasts, health stat values for vaccination counts. Background tint at 10% opacity.
- **Warning Amber** (#FFA033): Due-soon status dots (with pulse animation), warning alert cards, sensitive-stomach badges and checkbox. Background tint at 10% opacity.
- **Danger Red** (#FF5252): Overdue status dots (with fast pulse), danger alert cards, delete buttons, error toasts. Background tint at 8% opacity.
- **Info Blue** (#64B5F6): Water progress bar fill, age badges, info-alert cards. Background tint at 10% opacity.

### Neutral
- **Paper Cream** (#F5F1EE): Page background. A warm off-white with just enough chroma to feel human, not enough to read as beige. Paired with three subtle radial gradients for atmospheric depth.
- **Paper Warm** (#FAF7F5): Secondary background fill — form inputs, stat tiles, button backgrounds, checkbox cards, section dividers. Slightly lighter and warmer than the page background.
- **Surface White** (#FFFFFF): Solid card backgrounds (pet cards, modals). Opaque anchor in a translucent system.
- **Surface Glass** (rgba(255, 255, 255, 0.72)): The primary surface material. Used on cards, header, and tab bar, backed by `backdrop-filter: saturate(180%) blur(20px)`. Hover state lifts to 0.88 opacity.
- **Ink Primary** (#1D1D1F): Body text, headings, card titles, pet names. Apple's near-black — softer than pure #000.
- **Ink Secondary** (#6E6E73): Form labels, alert descriptions, secondary metadata. Apple's medium gray.
- **Ink Tertiary** (#8E8E93): Subtitles, hints, chart labels, inactive states. Apple's light gray.
- **Ink Placeholder** (#B0B0B8): Input placeholders, empty chart text, disabled labels. Must meet 4.5:1 contrast against input backgrounds.

### Named Rules
**The One Accent Rule.** Warm Coral is the only accent color on any given screen. Cat Pink and Dog Gold appear only as type identifiers (never as decoration). Semantic colors appear only on status indicators (never as section accents). This constraint is what makes the system read as "professional" rather than "colorful."

**The Tinted Neutral Rule.** Paper Cream carries a 0.005–0.01 chroma shift toward coral's hue. It reads as warm without reading as beige. Never tint neutrals toward a generic warm-yellow default; the tint must trace back to the brand's own coral.

## 3. Typography

**Display Font:** SF Pro Display (with -apple-system, BlinkMacSystemFont, PingFang SC fallback)
**Body Font:** SF Pro Text (with -apple-system, BlinkMacSystemFont, PingFang SC, Microsoft YaHei fallback)
**Label Font:** SF Pro Text at smaller sizes and medium weight

**Character:** A single humanist sans family across all roles, relying on weight contrast (400 → 500 → 600 → 700) rather than typeface mixing. The system stack ensures native rendering on every platform — SF Pro on Apple devices, PingFang SC / Microsoft YaHei on Windows and Android. Rounded variant (`SF Pro Rounded`) is available but currently unused.

### Hierarchy
- **Card Title** (600 weight, `clamp(1.125rem, 1.05rem + 0.3vw, 1.375rem)`, 1.25 line-height): Section headings within cards. Always paired with a coral icon. `text-wrap: balance` for even line distribution.
- **Body** (400 weight, `clamp(0.9375rem, 0.9rem + 0.15vw, 1rem)`, 1.5 line-height): Primary content text. Capped at 65–75ch within prose contexts. Form inputs, descriptions, and list items use this size.
- **Small Body** (400 weight, `clamp(0.75rem, 0.7rem + 0.2vw, 0.875rem)`, 1.5 line-height): Secondary descriptions, medical record dates, alert content.
- **Label** (500–600 weight, `clamp(0.6875rem, 0.65rem + 0.15vw, 0.75rem)`, normal line-height): Form labels, badge text, chart axis labels, tab labels. Medium weight minimum for legibility at small sizes.
- **Health Stat** (700 weight, `clamp(1.375rem, 1.25rem + 0.5vw, 1.75rem)`, tight line-height): Large numerals in the health summary section. Letter-spacing: -0.5px for compact number display.

### Named Rules
**The Weight-Contrast Rule.** Adjacent hierarchy levels must differ by at least one weight step (400 → 500, 500 → 600) or 1.25× size ratio. Never use 500-weight body next to 500-weight labels — they blur together.

**The Single-Family Rule.** One typeface family across the entire interface. Do not introduce a second family for "variety." Weight, size, and color provide all the hierarchy this system needs.

## 4. Elevation

Functional layering through frosted glass and soft shadows. The system uses three depth planes: background (cream, static), surface (glass cards, scrollable content), and chrome (header, tab bar — persistent, highest). Glass is never decorative; every blurred surface separates a persistent element from scrollable content beneath it.

Shadows are applied sparingly — only to communicate state change (hover, active) or to lift interactive elements above the glass surface. At rest, most surfaces are flat. The glass blur itself creates the primary depth cue; shadows reinforce it on interaction.

### Shadow Vocabulary
- **Ambient Card** (`0 1px 3px rgba(0,0,0,0.04), 0 1px 2px rgba(0,0,0,0.06)`): Default card shadow at rest. Barely perceptible — just enough to separate the card from the cream background.
- **Lifted Card** (`0 4px 12px rgba(0,0,0,0.05), 0 2px 4px rgba(0,0,0,0.06)`): Pet cards in the carousel, dropdowns, pickers. Slightly more presence than ambient.
- **Floating Element** (`0 8px 32px rgba(0,0,0,0.06), 0 4px 8px rgba(0,0,0,0.04)`): Toasts, modals, bottom sheets. Clear separation from the page.
- **Modal** (`0 16px 48px rgba(0,0,0,0.08), 0 8px 16px rgba(0,0,0,0.04)`): Full-screen overlays. Strongest shadow in the system.
- **Primary Glow** (`0 4px 16px rgba(255, 123, 92, 0.3)`): Applied to the header icon, active pet cards, and primary buttons. A colored halo that signals the coral accent's presence. Also appears as a focus-ring glow (`0 0 0 3px rgba(255, 123, 92, 0.25)`).
- **Card Hover** (`0 12px 40px rgba(0,0,0,0.08), 0 4px 12px rgba(0,0,0,0.04)`): Applied on card hover (desktop). Creates a pronounced lift effect.

### Named Rules
**The Functional Glass Rule.** Backdrop-filter blur is reserved for elements that persist across scroll (header, tab bar) or stack above the page (modals, toasts). Cards use a lighter blur (12px) — enough to suggest translucency without distracting from content. Never apply glass to decorative containers.

**The Flat-By-Default Rule.** Surfaces are flat at rest. Shadows appear only as a response to state: hover lifts a card, focus adds a glow ring, a modal darkens the backdrop. If a shadow is always visible, it's ambient-level only.

## 5. Components

Every component uses `clamp()` for fluid sizing, spring-curve transitions for state changes, and 44px minimum touch targets on interactive elements.

### Buttons
- **Shape:** Fully rounded pill (`border-radius: 9999px`). No square or subtly-rounded buttons.
- **Primary:** 135° gradient from Coral Light to Warm Coral, white text (600 weight), primary glow shadow. Full-width by default. Hover intensifies glow and lifts 1px. Press scales to 0.96. Label pattern: verb + object in Chinese.
- **Danger:** White background, Danger Red text, 1.5px solid border at 20% red opacity. Hover adds 4% red background tint. Used for destructive actions (delete pet, remove record).
- **Outline:** Transparent background, Warm Coral text, 1.5px border at 25% coral opacity. Hover adds 6% coral background tint.
- **Icon-Only:** 36×36px circle, Paper Warm background, 1px border. Used for header back/action buttons and medical record delete. Hover lifts to white with ambient shadow. Press scales to 0.92.

### Chips / Badges
- **Style:** `display: inline-flex`, `padding: 3px 10px`, fully rounded (`9999px`), 10px font size (the `--font-size-xs` clamp), 500 weight, 0.2px letter-spacing.
- **Type badges (Cat/Dog):** Tinted backgrounds at 12% opacity with matching text and 35% opacity borders. Cat Pink for cats, Dog Gold for dogs.
- **Status badges (Age, Breed, Sensitive):** Each uses a distinct semantic color with matching tinted background. Age = Info Blue, Breed = Success Green, Sensitive Stomach = Warning Amber.
- **Medical status tags (Due/Overdue/Completed):** 10px bold, fully rounded. Due = Warning Amber bg + text, Overdue = Danger Red bg + text, Completed = Success Green bg + text.

### Cards / Containers
- **Corner Style:** 24px radius (`--radius-xl`). Consistent across all cards — the roundedness is a system signature.
- **Background:** Surface Glass (72% white + 12px backdrop blur) for content cards. Solid white for pet cards in the carousel (they sit above the glass surface).
- **Shadow Strategy:** Ambient Card shadow at rest. Card Hover shadow on hover (desktop only). Primary Glow shadow when a pet card is the snap-active or selected card.
- **Border:** 1px solid at 8% black opacity. Hover shifts to 12% opacity.
- **Internal Padding:** `clamp(16px, 3vw, 24px)`. Card header has `clamp(14px, 2.5vw, 20px)` bottom margin.

### Inputs / Fields
- **Style:** Paper Warm background, 1.5px solid border at 8% black opacity, 12px radius. 14px left padding (38px when there's a prefix icon). Text at body size. Placeholder at Ink Placeholder with 4.5:1 contrast against the Paper Warm background.
- **Focus:** Border shifts to Warm Coral, 3px coral glow ring (`0 0 0 3px rgba(255, 123, 92, 0.25)`), background lifts to white. Prefix icon shifts from placeholder gray to Warm Coral.
- **Error:** Border shifts to Danger Red, 3px red glow ring. Error message appears below in Danger Red at xs size.
- **Select:** Same styling plus a chevron-down arrow at right 14px. Arrow rotates 180° on focus.
- **Radio Group:** 2-column grid of radio cards. Each card shows an icon + label in Paper Warm background with 2px border. Checked state: type-appropriate tinted background + border (Cat Pink or Dog Gold), 4px matching halo, scale(1.03) pop. Hover lifts to white.

### Navigation
- **Tab Bar:** Fixed bottom, full-width, flexbox space-around. Surface Glass background with 30px heavy blur. 1px top border at 6% black. Items are 10px labels with 1.3rem icons. Active state: Warm Coral color, 1.1× scale on icon, 3px × 28px coral indicator bar above the item. Press scales to 0.9.
- **Header:** Sticky top. Inner bar uses Surface Glass with 20px blur, 24px radius, ambient shadow. Back button (left): hidden by default, fades in when navigation stack > 0. Action button (right): always visible, triggers pet creation. Title updates dynamically per route.

### Modals / Sheets
- **Bottom Sheet:** Slides up from bottom with `cubic-bezier(0.16, 1, 0.3, 1)` over 350ms. White surface, 24px top radius, max-height 85dvh. Dark translucent overlay with 8px backdrop blur. Drag handle: 36px × 5px gray bar.
- **Onboarding Modal:** Centered card with spring entrance (`cubic-bezier(0.34, 1.56, 0.64, 1)` over 400ms). White surface, 24px radius, max-width 440px. Close button at top-right.

### Breed Selector (Signature Component)
- **Style:** Full-height bottom sheet with search. Glass surface with heavy blur. Search input at top with breed-search-icon prefix. Scrollable list below with grouped sections (by size). Each item: 12px vertical padding, 12px gap, hover highlights to Paper Warm, selected state gets coral-tinted background + coral checkmark circle. Empty state shows a magnifying glass icon with "no match" text.

## 6. Do's and Don'ts

### Do:
- **Do** use Warm Coral as the only accent on any screen. One color carries the entire emotional load.
- **Do** use `clamp()` for all spacing and type values — the system is fluid, not breakpoint-driven.
- **Do** pair every data point with its pet's name and avatar. The pet is always the context.
- **Do** use glass (backdrop-filter blur) only for persistent chrome and overlay elements. Never for decorative containers.
- **Do** use spring-curve easing (`cubic-bezier(0.34, 1.56, 0.64, 1)`) for interactive scale responses — press feedback should feel forgiving, not abrupt.
- **Do** maintain 44px minimum touch targets on all interactive elements.
- **Do** wrap all animations in `@media (prefers-reduced-motion: reduce)` with instant fallbacks.

### Don't:
- **Don't** introduce a second accent color. No purple, no teal, no additional hue — the system's professionalism depends on this restraint.
- **Don't** use gamification patterns — no badges, streaks, points, leaderboards, or social features. This is health tracking, not a game.
- **Don't** use hospital-white (#FFFFFF) as a page background. The cream (#F5F1EE) is the system's neutral anchor.
- **Don't** use clinical data-table layouts with rows of raw numbers and sterile grid lines. Present data in cards with context.
- **Don't** use border-left or border-right greater than 1px as a colored accent stripe on cards or alerts. Use full borders, background tints, or leading icons instead.
- **Don't** use decorative glass morphism — no blurred containers that don't separate persistent from scrollable content.
- **Don't** use gradient text (`background-clip: text`). Use a single solid color from the ink scale.
- **Don't** use arbitrary z-index values. Use the defined scale: base (0), above (1), dropdown (10), sticky (100), tab-bar (150), overlay (200), toast (300), modal (400).
