---
name: Premium Academic Hub
colors:
  surface: '#f8f9ff'
  surface-dim: '#cbdbf5'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e5eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d3e4fe'
  on-surface: '#0b1c30'
  on-surface-variant: '#434655'
  inverse-surface: '#213145'
  inverse-on-surface: '#eaf1ff'
  outline: '#737686'
  outline-variant: '#c3c6d7'
  surface-tint: '#0053db'
  primary: '#004ac6'
  on-primary: '#ffffff'
  primary-container: '#2563eb'
  on-primary-container: '#eeefff'
  inverse-primary: '#b4c5ff'
  secondary: '#006e2f'
  on-secondary: '#ffffff'
  secondary-container: '#6bff8f'
  on-secondary-container: '#007432'
  tertiary: '#784b00'
  on-tertiary: '#ffffff'
  tertiary-container: '#996100'
  on-tertiary-container: '#ffeedd'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dbe1ff'
  primary-fixed-dim: '#b4c5ff'
  on-primary-fixed: '#00174b'
  on-primary-fixed-variant: '#003ea8'
  secondary-fixed: '#6bff8f'
  secondary-fixed-dim: '#4ae176'
  on-secondary-fixed: '#002109'
  on-secondary-fixed-variant: '#005321'
  tertiary-fixed: '#ffddb8'
  tertiary-fixed-dim: '#ffb95f'
  on-tertiary-fixed: '#2a1700'
  on-tertiary-fixed-variant: '#653e00'
  background: '#f8f9ff'
  on-background: '#0b1c30'
  surface-variant: '#d3e4fe'
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 48px
    fontWeight: '700'
    lineHeight: '1.1'
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '700'
    lineHeight: '1.2'
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '700'
    lineHeight: '1.2'
  headline-md:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: '1.3'
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: '1.6'
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.5'
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: '1'
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: '1'
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  gutter: 24px
  margin-mobile: 16px
  margin-desktop: 48px
  max-width: 1440px
---

## Brand & Style
The design system is engineered for a premium academic environment that balances the structured utility of a productivity suite with the encouraging, gamified feedback loops of modern learning platforms. The brand personality is scholarly yet accessible—think of it as a "digital concierge" for the modern student. 

The aesthetic follows a **Refined Minimalist** movement. It utilizes vast whitespace to reduce cognitive load during intense study sessions, punctuated by vibrant functional colors that signify progress and achievement. The interface avoids unnecessary ornamentation, relying on precise geometry, subtle motion, and clear information hierarchy to create a sense of calm and focus.

## Colors
This design system employs a high-clarity palette designed for extended reading and data visualization.

- **Primary (Blue):** Used for core actions, active states, and navigation highlights. It represents focus and trust.
- **Secondary (Green):** Reserved for success states, completed milestones, and positive progress indicators.
- **Accent (Amber):** Used sparingly for "streak" indicators, important reminders, and high-priority notifications.
- **Neutrals:** A scale of slate grays is used for typography and structural borders to maintain a sophisticated, non-distracting environment.

**Dark Mode Implementation:** In dark mode, surfaces transition to deep navy slates (`#1E293B`) rather than pure black to maintain soft contrast. Primary and secondary colors should be desaturated by 10% to ensure AAA accessibility against dark backgrounds.

## Typography
The system relies exclusively on **Inter** to leverage its exceptional legibility and systematic weight distribution. 

- **Headings:** Use tight letter-spacing (`-0.02em`) for display sizes to create a modern, "tucked" look similar to editorial layouts.
- **Body Text:** Maintain a generous line height (`1.5` or `1.6`) for long-form academic content to prevent eye strain.
- **Labels:** Use Medium or Semi-Bold weights for micro-copy and UI labels to distinguish them from body content even at smaller sizes.

## Layout & Spacing
The layout follows a **Fluid Grid** system with a focus on "logical grouping." 

- **Grid:** A 12-column system is used for desktop, 8-column for tablet, and 4-column for mobile.
- **Rhythm:** An 8px linear scale governs all spacing.
- **Containerization:** Content should be grouped into distinct card modules. On desktop, sidebars remain fixed at 280px, while the main content area expands to a maximum of 1440px to prevent line lengths from becoming unreadable.
- **Mobile Reflow:** Cards stack vertically with 16px bottom margins. Horizontal scrolling is permitted for "Quick Stats" chips to save vertical real estate.

## Elevation & Depth
This design system uses **Tonal Layers** combined with **Ambient Shadows** to create a sense of organized hierarchy.

1.  **Level 0 (Background):** The base layer (`#F8FAFC`). No shadow.
2.  **Level 1 (Cards/Sidebar):** Pure white surface. Shadow: `0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px -1px rgba(0, 0, 0, 0.1)`.
3.  **Level 2 (Active Elements/Modals):** Elevated surface. Shadow: `0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1)`.

In Dark Mode, elevation is communicated through **lighter surface fills** rather than shadows. The higher the elevation, the lighter the gray-blue fill.

## Shapes
The shape language is "Friendly Professional." 

- **Standard Elements:** Buttons, input fields, and small modules use `0.5rem` (8px).
- **Large Containers:** Dashboard cards and main content wrappers use `rounded-lg` (16px) to echo the friendly, rounded aesthetic of modern educational apps.
- **Interactive Feedback:** When hovered, interactive cards should subtly scale (1.01x) and increase shadow depth rather than changing border color.

## Components
- **Buttons:** Primary buttons use a solid `#2563EB` fill with white text. Secondary buttons use a light blue ghost style. All buttons have a height of 44px for a comfortable tap target.
- **Cards:** The central component of the dashboard. Must include a 16px internal padding and 16px corner radius. In dark mode, borders should be 1px solid `#334155`.
- **Progress Bars:** Inspired by gamification; use a 8px height with a fully rounded track. The filler uses a gradient from Primary to Secondary to indicate momentum.
- **Input Fields:** Minimalist style with a 1px border. On focus, the border thickens to 2px and changes to the Primary color, accompanied by a soft blue outer glow (3px).
- **Chips/Badges:** Small, rounded-full shapes used for course tags or status. Use high-contrast text on low-opacity background fills (e.g., Green text on 10% opacity Green background).
- **Icons:** Use **Lucide Icons** with a `2px` stroke width to match the weight of the Inter typeface.