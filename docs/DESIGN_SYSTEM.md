# Design System & UI/UX Specifications
## SwahiliConnect - "Modern Savanna" Aesthetic

**Document Version:** 1.0
**Date:** December 2, 2025
**Design Philosophy:** Warmth meets Professionalism

---

## Table of Contents
1. [Design Philosophy](#design-philosophy)
2. [Color Palette](#color-palette)
3. [Typography](#typography)
4. [Component Library](#component-library)
5. [Layout Specifications](#layout-specifications)
6. [Responsive Design](#responsive-design)
7. [Accessibility Standards](#accessibility-standards)

---

## 1. Design Philosophy

### Core Principles

**1. Warmth Meets Professionalism**
- Unlike cold, "tech startup blue" platforms, SwahiliConnect embraces the warmth of East African culture
- Colors inspired by the savanna: earth tones, golden sunsets, ocean blues
- Every interaction should feel human, not transactional

**2. Trust Through Simplicity**
- This is a financial platform handling real money
- UI must be clear, unambiguous, and transparent
- No hidden fees, no confusing navigation

**3. Mobile-First Reality**
- 70% of East African users access internet via mobile
- Desktop is a bonus; mobile is the primary experience
- Touch targets minimum 44x44px (Apple HIG standards)

**4. Low-Bandwidth Optimization**
- Every image must be WebP with aggressive compression
- Lazy loading for below-the-fold content
- Skeleton screens instead of spinners (perceived performance)

**5. Cultural Sensitivity**
- Swahili language integration (not just English)
- Imagery featuring East African people (diverse skin tones)
- Avoid Western-centric design patterns

---

## 2. Color Palette

### Primary Colors

```css
/* Savanna Gold - Primary Brand Color */
--primary-gold: #D4A574;        /* Main CTA buttons, links */
--primary-gold-light: #E8C8A0;  /* Hover states */
--primary-gold-dark: #B8874E;   /* Active states */

/* Ocean Teal - Secondary/Trust Color */
--secondary-teal: #2C7A7B;      /* Tutor profiles, success states */
--secondary-teal-light: #319795; /* Hover states */
--secondary-teal-dark: #234E52;  /* Active states */

/* Sunset Orange - Accent/Attention */
--accent-orange: #DD6B20;        /* Notifications, warnings */
--accent-orange-light: #ED8936;  /* Hover states */
--accent-orange-dark: #C05621;   /* Active states */
```

### Neutral Colors (Paper White & Charcoal)

```css
/* Background Colors */
--bg-primary: #FBF8F3;           /* Main background (warm white) */
--bg-secondary: #F5F0E8;         /* Card backgrounds */
--bg-tertiary: #FFFFFF;          /* Pure white for contrast */

/* Text Colors */
--text-primary: #2D2420;         /* Main text (warm black) */
--text-secondary: #6B5E4F;       /* Secondary text */
--text-tertiary: #9C8D7B;        /* Muted text (timestamps, captions) */
--text-inverted: #FFFFFF;        /* Text on dark backgrounds */
```

### Semantic Colors

```css
/* Success - Green (Money received, session completed) */
--success: #38A169;
--success-light: #48BB78;
--success-dark: #2F855A;
--success-bg: #F0FFF4;

/* Error - Red (Payment failed, low balance) */
--error: #E53E3E;
--error-light: #FC8181;
--error-dark: #C53030;
--error-bg: #FFF5F5;

/* Warning - Amber (Low balance warning) */
--warning: #DD6B20;
--warning-light: #ED8936;
--warning-dark: #C05621;
--warning-bg: #FFFAF0;

/* Info - Blue (System messages) */
--info: #3182CE;
--info-light: #4299E1;
--info-dark: #2C5282;
--info-bg: #EBF8FF;
```

### Usage Guidelines

**Primary Gold:**
- Main CTA buttons ("Start Session", "Top Up Wallet")
- Active navigation items
- Hyperlinks in body text
- Progress indicators

**Ocean Teal:**
- Tutor cards and profiles (trust indicator)
- Success confirmations
- Verified badges
- Secondary buttons

**Sunset Orange:**
- Urgent notifications ("Low Balance!")
- Alert banners
- Important system messages
- Live session indicators

---

## 3. Typography

### Font Stack

**Serif (Headings & Trust Elements):**
```css
--font-serif: 'Merriweather', 'Georgia', 'Times New Roman', serif;
```
**Why Merriweather?**
- Designed for screen readability (even at small sizes)
- Conveys trust and academic authority
- Excellent support for diacritics (Swahili characters: ā, ē, ī)
- Open-source (Google Fonts)

**Sans-Serif (UI Elements):**
```css
--font-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
```
**Why Inter?**
- Optimized for UI (tall x-height, open apertures)
- 18 weights available (flexibility)
- Tabular numbers (critical for pricing display)
- Excellent multi-language support

### Type Scale

```css
/* Mobile-First Scale (rem units, base 16px) */
--text-xs: 0.75rem;     /* 12px - Captions, timestamps */
--text-sm: 0.875rem;    /* 14px - Secondary text */
--text-base: 1rem;      /* 16px - Body text */
--text-lg: 1.125rem;    /* 18px - Emphasized text */
--text-xl: 1.25rem;     /* 20px - H4 */
--text-2xl: 1.5rem;     /* 24px - H3 */
--text-3xl: 1.875rem;   /* 30px - H2 */
--text-4xl: 2.25rem;    /* 36px - H1 (mobile) */
--text-5xl: 3rem;       /* 48px - H1 (desktop) */
```

### Font Weights

```css
--font-normal: 400;
--font-medium: 500;     /* Emphasized text, buttons */
--font-semibold: 600;   /* H4, H5, H6 */
--font-bold: 700;       /* H1, H2, H3 */
```

### Line Heights

```css
--leading-tight: 1.25;   /* Headings */
--leading-snug: 1.375;   /* Short paragraphs */
--leading-normal: 1.5;   /* Body text (optimal readability) */
--leading-relaxed: 1.625; /* Long-form content */
```

### Usage Examples

**H1 (Page Titles):**
```css
.h1 {
  font-family: var(--font-serif);
  font-size: var(--text-4xl);
  font-weight: var(--font-bold);
  line-height: var(--leading-tight);
  color: var(--text-primary);
}
@media (min-width: 768px) {
  .h1 { font-size: var(--text-5xl); }
}
```

**Body Text:**
```css
.body {
  font-family: var(--font-sans);
  font-size: var(--text-base);
  font-weight: var(--font-normal);
  line-height: var(--leading-normal);
  color: var(--text-primary);
}
```

**Button Text:**
```css
.button-text {
  font-family: var(--font-sans);
  font-size: var(--text-base);
  font-weight: var(--font-medium);
  letter-spacing: 0.01em; /* Slight spacing for clarity */
}
```

---

## 4. Component Library

### 4.1 Buttons

**Primary Button (Main Actions):**
```tsx
<button className="
  bg-primary-gold hover:bg-primary-gold-light
  active:bg-primary-gold-dark
  text-white font-medium
  px-6 py-3 rounded-lg
  transition-colors duration-200
  shadow-md hover:shadow-lg
  disabled:bg-gray-300 disabled:cursor-not-allowed
">
  Start Session
</button>
```

**Secondary Button (Alternative Actions):**
```tsx
<button className="
  bg-transparent border-2 border-primary-gold
  text-primary-gold hover:bg-primary-gold-light/10
  font-medium px-6 py-3 rounded-lg
  transition-all duration-200
">
  View Profile
</button>
```

**Danger Button (Destructive Actions):**
```tsx
<button className="
  bg-error hover:bg-error-dark
  text-white font-medium
  px-6 py-3 rounded-lg
  transition-colors duration-200
">
  Cancel Session
</button>
```

**Icon Button (Minimal Actions):**
```tsx
<button className="
  p-2 rounded-full
  hover:bg-gray-100
  transition-colors
  active:scale-95
">
  <IconComponent className="w-5 h-5 text-gray-600" />
</button>
```

### 4.2 Tutor Card

```tsx
<div className="
  bg-white rounded-xl
  border border-gray-200
  overflow-hidden
  shadow-sm hover:shadow-md
  transition-shadow duration-200
  cursor-pointer
">
  {/* Header with Avatar */}
  <div className="relative h-32 bg-gradient-to-br from-teal-400 to-teal-600">
    <img
      src={tutor.avatar_url}
      alt={tutor.full_name}
      className="
        absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2
        w-24 h-24 rounded-full
        border-4 border-white
        object-cover
      "
    />
  </div>

  {/* Content */}
  <div className="pt-14 px-6 pb-6">
    {/* Name & Verification Badge */}
    <div className="flex items-center justify-center gap-2 mb-2">
      <h3 className="text-xl font-semibold text-gray-900">
        {tutor.full_name}
      </h3>
      {tutor.verification_status === 'approved' && (
        <BadgeCheck className="w-5 h-5 text-teal-600" />
      )}
    </div>

    {/* Accent Tag */}
    <div className="flex justify-center mb-3">
      <span className="
        px-3 py-1 rounded-full
        bg-teal-50 text-teal-700
        text-sm font-medium
      ">
        {tutor.accent} Swahili
      </span>
    </div>

    {/* Rating */}
    <div className="flex items-center justify-center gap-1 mb-3">
      <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
      <span className="text-gray-900 font-semibold">
        {tutor.average_rating.toFixed(1)}
      </span>
      <span className="text-gray-500 text-sm">
        ({tutor.total_reviews} reviews)
      </span>
    </div>

    {/* Bio */}
    <p className="text-sm text-gray-600 text-center mb-4 line-clamp-2">
      {tutor.bio}
    </p>

    {/* Price & CTA */}
    <div className="flex items-center justify-between">
      <div>
        <p className="text-2xl font-bold text-gray-900">
          ${tutor.price_per_minute}
          <span className="text-sm font-normal text-gray-500">/min</span>
        </p>
      </div>
      <button className="
        bg-primary-gold hover:bg-primary-gold-light
        text-white font-medium
        px-4 py-2 rounded-lg
        transition-colors
      ">
        Book Now
      </button>
    </div>
  </div>
</div>
```

### 4.3 Wallet Balance Widget

```tsx
<div className="
  bg-gradient-to-br from-primary-gold to-primary-gold-dark
  rounded-xl p-6
  shadow-lg
  text-white
">
  {/* Header */}
  <div className="flex items-center justify-between mb-4">
    <h3 className="text-lg font-medium opacity-90">Wallet Balance</h3>
    <Wallet className="w-6 h-6 opacity-75" />
  </div>

  {/* Balance */}
  <div className="mb-4">
    <p className="text-4xl font-bold tabular-nums">
      ${balance.toFixed(2)}
    </p>
    {isLowBalance && (
      <p className="text-sm mt-2 flex items-center gap-1">
        <AlertTriangle className="w-4 h-4" />
        Low balance - Top up to continue sessions
      </p>
    )}
  </div>

  {/* CTA */}
  <button className="
    w-full bg-white text-primary-gold
    font-semibold py-3 rounded-lg
    hover:bg-gray-50
    transition-colors
  ">
    Add Funds
  </button>
</div>
```

### 4.4 Alert Banners

**Low Balance Warning:**
```tsx
<div className="
  bg-warning-bg border-l-4 border-warning
  p-4 rounded-r-lg
  flex items-start gap-3
">
  <AlertCircle className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
  <div>
    <h4 className="font-semibold text-warning-dark mb-1">
      Low Balance Warning
    </h4>
    <p className="text-sm text-gray-700">
      You have {remainingMinutes} minutes remaining. Top up now to avoid interruption.
    </p>
  </div>
  <button className="
    ml-auto px-4 py-2
    bg-warning text-white
    rounded-lg font-medium
    hover:bg-warning-dark
    transition-colors
  ">
    Top Up
  </button>
</div>
```

**Session Ending (Critical):**
```tsx
<div className="
  bg-error text-white
  p-4 rounded-lg
  flex items-center justify-between
  animate-pulse
">
  <div className="flex items-center gap-3">
    <XCircle className="w-6 h-6" />
    <div>
      <h4 className="font-bold">Session Ending Soon</h4>
      <p className="text-sm opacity-90">
        Insufficient balance. Add funds in the next {countdown} seconds.
      </p>
    </div>
  </div>
  <button className="
    bg-white text-error
    px-6 py-2 rounded-lg
    font-bold
    hover:bg-gray-100
  ">
    Add Funds Now
  </button>
</div>
```

### 4.5 Network Indicator

```tsx
<div className="flex items-center gap-2 px-3 py-2 bg-gray-900/75 rounded-full">
  {/* Connection Dot */}
  <div className={cn(
    "w-2 h-2 rounded-full",
    quality === 'good' && "bg-green-400",
    quality === 'medium' && "bg-yellow-400",
    quality === 'poor' && "bg-red-400 animate-pulse"
  )} />

  {/* Text */}
  <span className="text-sm text-white">
    {quality === 'good' && 'Excellent'}
    {quality === 'medium' && 'Moderate'}
    {quality === 'poor' && 'Poor connection'}
  </span>

  {/* Optional: Signal Bars */}
  <div className="flex gap-0.5">
    {[1, 2, 3, 4].map((bar) => (
      <div
        key={bar}
        className={cn(
          "w-1 rounded-sm",
          bar === 1 && "h-1",
          bar === 2 && "h-2",
          bar === 3 && "h-3",
          bar === 4 && "h-4",
          bar <= (quality === 'good' ? 4 : quality === 'medium' ? 2 : 1)
            ? "bg-white"
            : "bg-white/25"
        )}
      />
    ))}
  </div>
</div>
```

---

## 5. Layout Specifications

### 5.1 Video Classroom Layout

**Desktop (>1024px):**
```
┌────────────────────────────────────────────────────────────────┐
│ HEADER (60px fixed)                                             │
│ ┌────────┐  SwahiliConnect  [Balance: $48]  [Network: Good]   │
│ └────────┘                                           [End Call] │
├────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────┐  ┌────────────────────────────────────┐  │
│  │                 │  │                                    │  │
│  │  VIDEO          │  │  WHITEBOARD                        │  │
│  │  (35% width)    │  │  (65% width)                       │  │
│  │                 │  │                                    │  │
│  │  ┌────────────┐ │  │  ┌──────────────────────────────┐ │  │
│  │  │ Tutor      │ │  │  │                              │ │  │
│  │  │ (large)    │ │  │  │  Canvas Area                 │ │  │
│  │  │            │ │  │  │                              │ │  │
│  │  └────────────┘ │  │  │                              │ │  │
│  │                 │  │  │                              │ │  │
│  │  ┌──────────┐   │  │  └──────────────────────────────┘ │  │
│  │  │ Student  │   │  │                                    │  │
│  │  │ (PiP)    │   │  │  [Tools: Pen, Eraser, Text]       │  │
│  │  └──────────┘   │  │  [Noun Class] [Resources]         │  │
│  │                 │  │                                    │  │
│  └─────────────────┘  └────────────────────────────────────┘  │
│                                                                 │
├────────────────────────────────────────────────────────────────┤
│ CHAT PANEL (250px height, collapsible)                         │
│ ┌────────────────────────────────────────────────────────────┐ │
│ │ [Message input...]                        [📎] [Send]     │ │
│ └────────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────┘
```

**Mobile (≤768px):**
```
┌─────────────────────┐
│ HEADER (compact)    │
│ [≡] SwahiliConnect  │
│ [$48] [Network: 🟢] │
├─────────────────────┤
│                     │
│  ┌───────────────┐  │
│  │               │  │
│  │ TUTOR VIDEO   │  │
│  │ (full width)  │  │
│  │               │  │
│  │  ┌─────────┐  │  │
│  │  │ Student │  │  │
│  │  │ (PiP)   │  │  │
│  │  └─────────┘  │  │
│  └───────────────┘  │
│                     │
├─────────────────────┤
│ TAB BAR             │
│ [Whiteboard] [Chat] │
│ [Grammar]           │
├─────────────────────┤
│                     │
│ ACTIVE TAB CONTENT  │
│ (scrollable)        │
│                     │
├─────────────────────┤
│ [End Call] button   │
└─────────────────────┘
```

### 5.2 Dashboard Layouts

**Student Dashboard:**
```
┌────────────────────────────────────────────────────────────┐
│ SIDEBAR (240px)                                             │
│ ┌────────────────┐                                          │
│ │ SwahiliConnect │  MAIN CONTENT                            │
│ ├────────────────┤  ┌─────────────────────────────────────┐ │
│ │ Dashboard      │  │ Welcome back, Jane!                 │ │
│ │ Find Tutors    │  ├─────────────────────────────────────┤ │
│ │ My Sessions    │  │                                     │ │
│ │ Wallet         │  │ [Wallet Widget] [Upcoming Session]  │ │
│ │ Messages       │  │                                     │ │
│ │ Settings       │  ├─────────────────────────────────────┤ │
│ └────────────────┘  │ Featured Tutors                     │ │
│                     │ [Tutor Card] [Tutor Card]          │ │
│                     │ [Tutor Card] [Tutor Card]          │ │
│                     └─────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────┘
```

**Mobile Dashboard (Bottom Navigation):**
```
┌─────────────────────┐
│ HEADER              │
│ SwahiliConnect      │
│ Hello, Jane         │
├─────────────────────┤
│                     │
│ SCROLLABLE CONTENT  │
│                     │
│ [Wallet Widget]     │
│ [Upcoming Session]  │
│ [Tutor Grid]        │
│                     │
├─────────────────────┤
│ BOTTOM NAV (60px)   │
│ [🏠] [🔍] [💬] [⚙️]│
└─────────────────────┘
```

---

## 6. Responsive Design

### Breakpoints

```css
/* Tailwind default breakpoints (aligned with design) */
--breakpoint-sm: 640px;   /* Small tablets, large phones */
--breakpoint-md: 768px;   /* Tablets */
--breakpoint-lg: 1024px;  /* Small laptops */
--breakpoint-xl: 1280px;  /* Desktops */
--breakpoint-2xl: 1536px; /* Large desktops */
```

### Touch Targets (Mobile)

```css
/* Minimum tap target size (WCAG AAA) */
.touch-target {
  min-width: 44px;
  min-height: 44px;
  padding: 8px; /* Increases effective touch area */
}
```

### Mobile-Specific Patterns

**1. Sticky Headers:**
```css
.mobile-header {
  position: sticky;
  top: 0;
  z-index: 50;
  backdrop-filter: blur(10px);
  background: rgba(251, 248, 243, 0.9);
}
```

**2. Bottom Sheets (for modals):**
```tsx
{/* Slide up from bottom instead of center modal */}
<Sheet>
  <SheetContent side="bottom" className="rounded-t-2xl max-h-[90vh]">
    {/* Top-up wallet content */}
  </SheetContent>
</Sheet>
```

**3. Swipe Gestures:**
- Swipe right on tutor card → View full profile
- Swipe left on message → Delete
- Pull down on chat → Refresh

---

## 7. Accessibility Standards

### WCAG 2.1 Level AA Compliance

**1. Color Contrast:**
```css
/* All text must meet 4.5:1 ratio (or 3:1 for large text) */

/* PASS: Primary text on white */
color: #2D2420; /* Contrast ratio: 14.2:1 */
background: #FBF8F3;

/* FAIL: Light gold text on white */
color: #E8C8A0; /* Contrast ratio: 1.8:1 ❌ */
background: #FFFFFF;

/* FIX: Use darker gold for text */
color: #B8874E; /* Contrast ratio: 4.7:1 ✓ */
background: #FFFFFF;
```

**2. Keyboard Navigation:**
```tsx
/* All interactive elements must be keyboard accessible */
<button
  onClick={handleClick}
  onKeyDown={(e) => e.key === 'Enter' && handleClick()}
  tabIndex={0}
  aria-label="Top up wallet"
>
  Add Funds
</button>

/* Skip links for screen reader users */
<a href="#main-content" className="sr-only focus:not-sr-only">
  Skip to main content
</a>
```

**3. ARIA Labels:**
```tsx
/* Balance display for screen readers */
<div aria-live="polite" aria-atomic="true">
  <span className="sr-only">Current wallet balance:</span>
  <span aria-label={`${balance} US dollars`}>
    ${balance.toFixed(2)}
  </span>
</div>

/* Loading states */
<button disabled aria-busy="true">
  <Spinner className="animate-spin" aria-hidden="true" />
  <span>Processing...</span>
</button>
```

**4. Focus Indicators:**
```css
/* Visible focus ring (never remove!) */
.focus-visible:focus {
  outline: 2px solid var(--primary-gold);
  outline-offset: 2px;
}

/* Exception: Custom focus styles for design consistency */
.button:focus-visible {
  outline: none;
  box-shadow: 0 0 0 3px rgba(212, 165, 116, 0.5);
}
```

**5. Alternative Text:**
```tsx
/* Tutor profile images */
<img
  src={tutor.avatar_url}
  alt={`${tutor.full_name}, ${tutor.accent} Swahili tutor`}
/>

/* Decorative images (empty alt) */
<img src="/decorative-pattern.svg" alt="" aria-hidden="true" />
```

---

## 8. Animation & Micro-interactions

### Transition Timing

```css
/* Standard easing curve */
--ease-standard: cubic-bezier(0.4, 0.0, 0.2, 1);
--ease-decelerate: cubic-bezier(0.0, 0.0, 0.2, 1); /* Entering */
--ease-accelerate: cubic-bezier(0.4, 0.0, 1, 1);   /* Exiting */

/* Duration */
--duration-fast: 150ms;    /* Hover states, tooltips */
--duration-normal: 200ms;  /* Button clicks, toggles */
--duration-slow: 300ms;    /* Modal open/close, page transitions */
```

### Example Animations

**Button Press (Haptic Feedback):**
```css
.button {
  transition: transform var(--duration-fast) var(--ease-standard);
}
.button:active {
  transform: scale(0.97);
}
```

**Loading Skeleton:**
```css
@keyframes shimmer {
  0% { background-position: -1000px 0; }
  100% { background-position: 1000px 0; }
}

.skeleton {
  background: linear-gradient(
    90deg,
    #f0f0f0 25%,
    #e0e0e0 50%,
    #f0f0f0 75%
  );
  background-size: 1000px 100%;
  animation: shimmer 2s infinite;
}
```

**Balance Update (Celebratory):**
```tsx
{/* When wallet balance increases */}
<motion.div
  initial={{ scale: 1 }}
  animate={{ scale: [1, 1.1, 1] }}
  transition={{ duration: 0.4 }}
>
  ${balance.toFixed(2)}
</motion.div>
```

---

## 9. Iconography

**Icon Library:** Lucide React (https://lucide.dev)

**Why Lucide?**
- Consistent design language
- Tree-shakeable (only import icons you use)
- Optimized SVGs (small bundle size)
- Active maintenance

**Icon Sizes:**
```css
--icon-xs: 12px;  /* Inline with text */
--icon-sm: 16px;  /* Small buttons, badges */
--icon-md: 20px;  /* Standard buttons */
--icon-lg: 24px;  /* Large buttons, nav items */
--icon-xl: 32px;  /* Feature icons */
```

**Key Icons:**
- Wallet: `<Wallet />`
- Video: `<Video />`, `<VideoOff />`
- Microphone: `<Mic />`, `<MicOff />`
- Alert: `<AlertCircle />`, `<AlertTriangle />`
- Success: `<CheckCircle />`, `<BadgeCheck />`
- Settings: `<Settings />`, `<User />`

---

## 10. Implementation Checklist

**Phase 1: Design Tokens**
- [ ] Create Tailwind config with custom colors
- [ ] Add custom font families (Merriweather, Inter)
- [ ] Define spacing scale
- [ ] Set up breakpoints

**Phase 2: Core Components**
- [ ] Button variants (primary, secondary, danger)
- [ ] Input fields (text, email, password)
- [ ] Select dropdowns
- [ ] Modals/Sheets
- [ ] Toast notifications

**Phase 3: Complex Components**
- [ ] Tutor card
- [ ] Wallet widget
- [ ] Video room layout
- [ ] Noun class sidebar
- [ ] Network indicator

**Phase 4: Testing**
- [ ] Color contrast audit (WCAG)
- [ ] Keyboard navigation test
- [ ] Screen reader test (NVDA/JAWS)
- [ ] Mobile device testing (iOS/Android)
- [ ] Low-bandwidth simulation

---

**Document Status:** Ready for Implementation
**Design Tools:** Figma mockups recommended before development
**Version Control:** Store design tokens in `/styles/design-system.css`
