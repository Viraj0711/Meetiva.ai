# Meetiva Design System — MASTER

**Product Type:** AI Meeting Intelligence Platform (SaaS Productivity)
**Generated:** 2026-11-26 | **Source:** UI-UX Pro Max + Frontend Design Skill

---

## 1. PATTERN: Product Demo + Features

**Conversion Strategy:** Use interactive demo only when it explains value better than static media. Provide captions, transcript, visible play/pause controls, and non-video fallback. Do not autoplay under reduced motion.

**Sections:**
1. **Hero** — Value prop + live demo mockup
2. **Product Demo** — Interactive or animated product walkthrough
3. **Feature Breakdown** — Per-section deep dives
4. **Social Proof** — Testimonials with real metrics
5. **Pricing** — Transparent tier comparison
6. **CTA** — Sticky, context-aware

---

## 2. STYLE: AI-Native UI

**Mode Support:** Light (primary) + Dark (full support)
**Keywords:** Conversational, voice, assistant, agentic, ambient, minimal chrome, streaming text, AI interactions
**Best For:** AI products, chatbots, voice assistants, copilots, AI-powered tools, conversational interfaces
**Performance:** cost: low | drivers: none
**Accessibility:** risk: low | requires: contrast-text-4.5, keyboard, visible-focus, reduced-motion

---

## 3. COLOR SYSTEM (OKLCH / CSS Variables)

### Light Mode (Primary)
```css
:root {
  /* Core Brand */
  --color-primary: #7C3AED;        /* AI Purple - primary actions, links, focus */
  --color-primary-foreground: #FFFFFF;
  --color-primary-hover: #6D28D9;
  --color-primary-muted: #F3E8FF;  /* 10% opacity for backgrounds */

  --color-secondary: #A78BFA;      /* Lighter purple - secondary actions */
  --color-secondary-foreground: #0F172A;
  --color-secondary-muted: #F3E8FF;

  --color-accent: #0891B2;         /* Cyan - AI/interactive elements, streaming */
  --color-accent-foreground: #FFFFFF;
  --color-accent-muted: #ECFEFF;   /* 10% opacity */

  /* Semantic */
  --color-success: #059669;
  --color-success-foreground: #FFFFFF;
  --color-success-muted: #ECFDF5;

  --color-warning: #D97706;
  --color-warning-foreground: #FFFFFF;
  --color-warning-muted: #FFF8E1;

  --color-destructive: #DC2626;
  --color-destructive-foreground: #FFFFFF;
  --color-destructive-muted: #FEF2F2;

  /* Neutrals */
  --color-background: #FAF5FF;     /* Subtle purple tint */
  --color-foreground: #1E1B4B;     /* Deep navy */
  --color-card: #FFFFFF;
  --color-card-foreground: #1E1B4B;
  --color-popover: #FFFFFF;
  --color-popover-foreground: #1E1B4B;

  --color-muted: #F3E8FF;          /* Purple-tinted muted */
  --color-muted-foreground: #7C3AED; /* Purple for muted text */

  --color-border: #DDD6FE;         /* Purple-tinted border */
  --color-input: #FFFFFF;
  --color-input-background: #FAF5FF;
  --color-ring: #7C3AED;

  /* Sidebar specific */
  --color-sidebar: #FFFFFF;
  --color-sidebar-foreground: #1E1B4B;
  --color-sidebar-primary: #7C3AED;
  --color-sidebar-primary-foreground: #FFFFFF;
  --color-sidebar-accent: #F3E8FF;
  --color-sidebar-accent-foreground: #7C3AED;
  --color-sidebar-border: #DDD6FE;
  --color-sidebar-ring: #7C3AED;

  /* Radius */
  --radius: 1rem;                  /* 16px base */
  --radius-sm: calc(var(--radius) - 6px);  /* 10px */
  --radius-md: calc(var(--radius) - 4px);  /* 12px */
  --radius-lg: var(--radius);                /* 16px */
  --radius-xl: calc(var(--radius) + 4px);    /* 20px */
  --radius-2xl: calc(var(--radius) + 8px);   /* 24px */
}
```

### Dark Mode
```css
.dark {
  --color-primary: #A78BFA;
  --color-primary-foreground: #0F172A;
  --color-primary-hover: #C4B5FD;
  --color-primary-muted: #2E1065;

  --color-secondary: #8B5CF6;
  --color-secondary-foreground: #F8FAFC;
  --color-secondary-muted: #2E1065;

  --color-accent: #22D3EE;
  --color-accent-foreground: #0F172A;
  --color-accent-muted: #0E4D56;

  --color-success: #10B981;
  --color-success-foreground: #0F172A;
  --color-success-muted: #064E3B;

  --color-warning: #F59E0B;
  --color-warning-foreground: #0F172A;
  --color-warning-muted: #78350F;

  --color-destructive: #EF4444;
  --color-destructive-foreground: #FFFFFF;
  --color-destructive-muted: #7F1D1D;

  --color-background: #0F0A1E;
  --color-foreground: #F8FAFC;
  --color-card: #1A1530;
  --color-card-foreground: #F8FAFC;
  --color-popover: #1A1530;
  --color-popover-foreground: #F8FAFC;

  --color-muted: #1E1B4B;
  --color-muted-foreground: #A78BFA;

  --color-border: #2E2650;
  --color-input: #1A1530;
  --color-input-background: #0F0A1E;
  --color-ring: #A78BFA;

  --color-sidebar: #1A1530;
  --color-sidebar-foreground: #F8FAFC;
  --color-sidebar-primary: #A78BFA;
  --color-sidebar-primary-foreground: #0F172A;
  --color-sidebar-accent: #1E1B4B;
  --color-sidebar-accent-foreground: #A78BFA;
  --color-sidebar-border: #2E2650;
  --color-sidebar-ring: #A78BFA;
}
```

### Chart Colors (Categorical - Accessible)
```css
:root {
  --chart-1: #7C3AED;   /* Primary purple */
  --chart-2: #0891B2;   /* Accent cyan */
  --chart-3: #059669;   /* Success green */
  --chart-4: #D97706;   /* Warning amber */
  --chart-5: #DC2626;   /* Destructive red */
  --chart-6: #A78BFA;   /* Light purple */
  --chart-7: #22D3EE;   /* Light cyan */
  --chart-8: #10B981;   /* Light green */
}
```

---

## 4. TYPOGRAPHY

### Font Families
```css
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Space+Grotesk:wght@400;500;600;700&display=swap');

/* Display/Headings: Space Grotesk - tech, modern, distinctive */
/* Body/UI: DM Sans - clean, readable, humanist */
```

### Type Scale (CSS Variables)
```css
:root {
  /* Display */
  --text-display-xl: clamp(48px, 6vw, 72px);   /* Hero headlines */
  --text-display-lg: clamp(36px, 4.5vw, 56px);  /* Section headlines */
  --text-display-md: clamp(30px, 3.5vw, 44px);  /* Card headlines */
  --text-display-sm: clamp(24px, 3vw, 32px);    /* Small headlines */

  /* Headings */
  --text-h1: clamp(32px, 4vw, 48px);
  --text-h2: clamp(28px, 3.5vw, 40px);
  --text-h3: clamp(22px, 2.5vw, 32px);
  --text-h4: clamp(18px, 2vw, 24px);
  --text-h5: clamp(16px, 1.5vw, 20px);
  --text-h6: clamp(14px, 1.25vw, 16px);

  /* Body */
  --text-lg: 1.125rem;     /* 18px - lead paragraphs */
  --text-base: 1rem;       /* 16px - body */
  --text-sm: 0.875rem;     /* 14px - secondary */
  --text-xs: 0.75rem;      /* 12px - captions */
  --text-2xs: 0.625rem;    /* 10px - micro labels */

  /* Line Heights */
  --leading-tight: 1.1;
  --leading-snug: 1.375;
  --leading-normal: 1.5;
  --leading-relaxed: 1.625;
  --leading-loose: 2;

  /* Letter Spacing */
  --tracking-tight: -0.03em;
  --tracking-normal: 0;
  --tracking-wide: 0.02em;
  --tracking-wider: 0.04em;
  --tracking-widest: 0.1em;
}
```

### Usage Rules
- **Display/Headlines:** Space Grotesk, weights 600-700, tight tracking
- **Body/UI Text:** DM Sans, weights 400-500, normal tracking
- **Code/Mono:** JetBrains Mono (if needed)
- **Max line length:** 75ch for body, 60ch for comfortable reading

---

## 5. SPACING SYSTEM

```css
:root {
  /* Base unit: 4px */
  --space-0: 0;
  --space-1: 0.25rem;   /* 4px */
  --space-2: 0.5rem;    /* 8px */
  --space-3: 0.75rem;   /* 12px */
  --space-4: 1rem;      /* 16px */
  --space-5: 1.25rem;   /* 20px */
  --space-6: 1.5rem;    /* 24px */
  --space-7: 1.75rem;   /* 28px */
  --space-8: 2rem;      /* 32px */
  --space-9: 2.25rem;   /* 36px */
  --space-10: 2.5rem;   /* 40px */
  --space-12: 3rem;     /* 48px */
  --space-14: 3.5rem;   /* 56px */
  --space-16: 4rem;     /* 64px */
  --space-20: 5rem;     /* 80px */
  --space-24: 6rem;     /* 96px */
  --space-28: 7rem;     /* 112px */
  --space-32: 8rem;     /* 128px */
}
```

### Density Settings (via `--density` dial)
- **Low (marketing):** 24-96px scale — generous breathing room
- **Standard (default):** 16-64px scale — balanced
- **High (dashboard):** 8-32px scale — dense, data-rich

---

## 6. EFFECTS & ANIMATIONS

### Key Effects (AI-Native)
| Effect | Use Case | Duration | Easing |
|--------|----------|----------|--------|
| **Typing indicator** | AI processing states | 1.4s infinite | cubic-bezier(0.4, 0, 0.6, 1) |
| **Streaming text** | AI response rendering | Per-char ~30ms | linear |
| **Pulse ring** | Live/recording indicators | 2s infinite | ease-out |
| **Smooth reveal** | Page/section entrance | 400-600ms | cubic-bezier(0.16, 1, 0.3, 1) |
| **Context card expand** | Progressive disclosure | 250ms | cubic-bezier(0.4, 0, 0.2, 1) |

### Motion Tokens
```css
:root {
  --duration-instant: 0ms;
  --duration-fast: 100ms;
  --duration-normal: 200ms;
  --duration-slow: 300ms;
  --duration-slower: 500ms;

  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-in: cubic-bezier(0.4, 0, 1, 1);
  --ease-in-out: cubic-bezier(0.4, 0, 0.2, 1);
  --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
}
```

### Reduced Motion
```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

---

## 7. COMPONENT SPECIFICATIONS

### Button
```css
/* Variants: primary, secondary, ghost, outline, destructive, link */
/* Sizes: sm (32px h), md (40px h), lg (48px h) */
/* Radius: var(--radius-lg) = 16px */
/* Font: DM Sans 500 */

/* Primary: bg-primary text-primary-foreground, gradient hover */
/* Secondary: bg-secondary text-secondary-foreground */
/* Ghost: transparent, hover:bg-muted */
/* Outline: border-2 border-primary text-primary */
/* Destructive: bg-destructive text-destructive-foreground */
/* Link: text-primary underline-offset-2 hover:underline */
```

### Card
```css
/* Base: bg-card border border-border rounded-2xl */
/* Padding: var(--space-6) default */
/* Shadow: subtle, elevation-based */
/* Hover: translateY(-2px) + increased shadow */
/* Interactive: cursor-pointer + focus-visible ring */
```

### Input
```css
/* Base: bg-input border border-border rounded-xl */
/* Height: 40px (md), 32px (sm), 48px (lg) */
/* Focus: ring-2 ring-ring ring-offset-2 ring-offset-background */
/* Error: border-destructive focus:ring-destructive */
/* Label: DM Sans 500, var(--text-sm) */
```

### Badge
```css
/* Variants: default, secondary, destructive, outline, success, warning, accent */
/* Size: var(--text-2xs), px-2 py-0.5, rounded-full */
/* Font: DM Sans 600 */
```

### Avatar
```css
/* Sizes: xs (24), sm (32), md (40), lg (48), xl (56), 2xl (72) */
/* Fallback: bg-primary text-primary-foreground, Space Grotesk 600 */
```

### Sidebar Navigation Item
```css
/* Base: w-full flex items-center gap-3 px-3 py-2.5 rounded-xl */
/* Active: bg-primary-muted text-primary font-medium */
/* Inactive: text-muted-foreground hover:bg-muted */
/* Indicator: absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-primary */
/* Icon: size-5, color follows text */
```

### Top Bar
```css
/* Height: 56px (h-14) */
/* Background: bg-popover/95 backdrop-blur-md */
/* Border: border-b border-border */
/* Shadow: subtle bottom shadow */
```

---

## 8. LAYOUT SYSTEM

### Breakpoints (Mobile-First)
```css
:root {
  --bp-sm: 640px;   /* Mobile landscape */
  --bp-md: 768px;   /* Tablet */
  --bp-lg: 1024px;  /* Desktop */
  --bp-xl: 1280px;  /* Large desktop */
  --bp-2xl: 1536px; /* Ultra-wide */
}
```

### Container Widths
```css
:root {
  --container-sm: 640px;
  --container-md: 768px;
  --container-lg: 1024px;
  --container-xl: 1280px;
  --container-2xl: 1400px;  /* Max content width */
}
```

### Grid
- **Desktop (lg+):** 12-column grid, 24px gutter
- **Tablet (md):** 8-column grid, 16px gutter
- **Mobile (sm):** 4-column grid, 16px gutter

### Sidebar Widths
- **Collapsed:** 64px (icon only)
- **Expanded:** 256px (icon + label)
- **Mobile:** Full-width drawer (slide-over)

---

## 9. ICON SYSTEM

- **Library:** Lucide React (consistent, accessible, tree-shakable)
- **Sizes:** 16px (inline), 20px (default), 24px (large), 32px (feature)
- **Stroke Width:** 2 (default), 2.5 (active/emphasis)
- **Color:** Current text color (inherits), or semantic color
- **Never use emoji as icons**

---

## 10. ACCESSIBILITY CHECKLIST

- [ ] Color contrast ≥ 4.5:1 for text, 3:1 for UI elements
- [ ] Focus visible on all interactive elements (ring-2 ring-ring ring-offset-2)
- [ ] Keyboard navigable (Tab, Shift+Tab, Enter, Space, Escape, Arrows)
- [ ] ARIA labels on icon-only buttons
- [ ] Heading hierarchy sequential (h1→h2→h3...)
- [ ] Live regions for dynamic content (notifications, toasts)
- [ ] Reduced motion respected
- [ ] Touch targets ≥ 44×44px (mobile)
- [ ] Form labels visible, associated with inputs
- [ ] Error messages announced, near fields
- [ ] Skip to main content link

---

## 11. IMPLEMENTATION NOTES

### Tailwind v4 Integration
```css
@import "tailwindcss";
@import "tw-animate-css";

@custom-variant dark (&:is(.dark *));

@theme inline {
  /* Map all CSS variables to Tailwind utilities */
  --color-*: var(--color-*);
  --radius-*: var(--radius-*);
  --text-*: var(--text-*);
  --leading-*: var(--leading-*);
  --tracking-*: var(--tracking-*);
  --space-*: var(--space-*);
  --duration-*: var(--duration-*);
  --ease-*: var(--ease-*);
}
```

### Component Architecture
- Use compound components (Card + CardHeader + CardContent)
- Prefer CSS variables over hardcoded colors
- Export types from shared package
- Storybook for component documentation (future)

### Performance
- Lazy load heavy pages (Analytics, TeamsAdmin)
- Virtualize long lists (meetings, tasks)
- Optimize images (WebP/AVIF, lazy loading)
- Minimize bundle with code splitting

---

## 12. PAGE-SPECIFIC OVERRIDES

### Landing Page (`/`)
- Hero: Full viewport, animated background
- Product demo: Interactive mockup
- Features: 3-column grid, hover elevation
- Testimonials: Carousel on mobile, grid on desktop
- Pricing: Highlighted middle tier

### Dashboard (`/dashboard`)
- Sidebar: Collapsible, 256px expanded
- Top bar: 56px, sticky
- Content: Max-width 1400px, centered
- Grid: 12-col desktop, 8-col tablet, 4-col mobile

### Meeting Detail (`/dashboard/meetings/:id`)
- Two-column: Transcript (60%) + Insights (40%)
- Sticky insights panel on scroll
- Streaming text animation for AI summary

### Settings (`/dashboard/settings`)
- Tabbed layout: Integrations | Notifications | Preferences
- Form: Single column, max-width 600px
- Save: Sticky footer on mobile

---

## 13. ANTI-PATTERNS TO AVOID

- ❌ Heavy chrome + slow response feedback
- ❌ Generic SaaS card kit (identical rounded cards, same shadow)
- ❌ All-caps labels with middle dots
- ❌ Warm cream background + terracotta accent (Claude tell)
- ❌ Near-black + single acid accent
- ❌ Broadsheet newspaper columns
- ❌ Emoji as icons
- ❌ Fade-and-slide-up on every section
- ❌ Hover-only interactions (no touch equivalent)
- ❌ Hardcoded colors in components

---

## 14. VERSION HISTORY

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2026-11-26 | Initial design system from UI-UX Pro Max + Frontend Design analysis |