---
name: Academic Excellence System
colors:
  surface: '#f7f9fc'
  surface-dim: '#d8dadd'
  surface-bright: '#f7f9fc'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f4f7'
  surface-container: '#eceef1'
  surface-container-high: '#e6e8eb'
  surface-container-highest: '#e0e3e6'
  on-surface: '#191c1e'
  on-surface-variant: '#43474f'
  inverse-surface: '#2d3133'
  inverse-on-surface: '#eff1f4'
  outline: '#737780'
  outline-variant: '#c3c6d1'
  surface-tint: '#3a5f94'
  primary: '#001e40'
  on-primary: '#ffffff'
  primary-container: '#003366'
  on-primary-container: '#799dd6'
  inverse-primary: '#a7c8ff'
  secondary: '#745b00'
  on-secondary: '#ffffff'
  secondary-container: '#fecb00'
  on-secondary-container: '#6e5700'
  tertiary: '#1d1e1e'
  on-tertiary: '#ffffff'
  tertiary-container: '#323333'
  on-tertiary-container: '#9c9b9b'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d5e3ff'
  primary-fixed-dim: '#a7c8ff'
  on-primary-fixed: '#001b3c'
  on-primary-fixed-variant: '#1f477b'
  secondary-fixed: '#ffe08b'
  secondary-fixed-dim: '#f1c100'
  on-secondary-fixed: '#241a00'
  on-secondary-fixed-variant: '#584400'
  tertiary-fixed: '#e4e2e2'
  tertiary-fixed-dim: '#c7c6c6'
  on-tertiary-fixed: '#1b1c1c'
  on-tertiary-fixed-variant: '#464747'
  background: '#f7f9fc'
  on-background: '#191c1e'
  surface-variant: '#e0e3e6'
typography:
  display-lg:
    fontFamily: Playfair Display
    fontSize: 48px
    fontWeight: '700'
    lineHeight: '1.1'
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Playfair Display
    fontSize: 32px
    fontWeight: '700'
    lineHeight: '1.2'
  headline-lg:
    fontFamily: Playfair Display
    fontSize: 32px
    fontWeight: '600'
    lineHeight: '1.2'
  headline-md:
    fontFamily: Playfair Display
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
    lineHeight: '1.4'
    letterSpacing: 0.01em
  caption:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: '1.4'
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  unit: 8px
  container-max: 1280px
  gutter: 24px
  margin-mobile: 16px
  margin-desktop: 48px
  stack-sm: 8px
  stack-md: 16px
  stack-lg: 32px
---

## Brand & Style

The design system is rooted in the heritage of the University of Ibadan, balancing the gravity of West Africa’s premier academic institution with a forward-looking, modern digital experience. The brand personality is **authoritative, prestigious, and enlightened**. It seeks to evoke a sense of trust and intellectual rigor while remaining accessible to a global community of scholars, students, and alumni.

The visual style is **Modern Institutional**. It draws from classical academic aesthetics—defined by stable typography and a formal color palette—but executes them through a clean, minimalist lens. High-quality whitespace, crisp structural lines, and a focus on content hierarchy ensure the UI feels sophisticated rather than dated. The "visual essence" of the university's tradition is honored through the intentional use of the gold and navy palette, paired with a sophisticated "Tonal Layering" approach that mimics the depth of archival documents and campus architecture.

## Colors

The palette is anchored by **Navy Blue** (#003366), representing stability, depth, and the institution's history. **Gold** (#FFCC00) serves as a vibrant accent, signifying excellence and the "search for light." 

- **Primary (Navy Blue):** Used for headers, primary navigation, and high-emphasis buttons.
- **Secondary (Gold):** Used sparingly for interactive accents, progress indicators, and call-to-action highlights. It should never be used for body text.
- **Neutral (Light Gray/White):** A light gray (#F5F7FA) is utilized for page backgrounds to reduce eye strain and differentiate between content sections (cards vs. backgrounds).
- **Functional Colors:** Error, success, and warning states should be slightly muted to align with the institutional aesthetic, avoiding neon-bright variants.

## Typography

This design system utilizes a high-contrast pairing of a transitional serif and a modern neo-grotesque sans-serif. 

**Playfair Display** is reserved for headlines and display elements. Its high contrast and elegant serifs communicate the university's academic prestige. Use it for H1 through H3 to establish a clear editorial feel.

**Inter** is the workhorse for all body text, UI labels, and data. It is chosen for its exceptional legibility on digital screens, even at small sizes. 

**Key Rules:**
- Maintain generous line heights (1.5x - 1.6x) for body text to ensure scholarly readability.
- Use Navy Blue for headings to maintain brand consistency.
- Labels and captions should use Inter in medium or semibold weights to create a clear functional distinction from prose.

## Layout & Spacing

The layout philosophy follows a **Fixed Grid** model for desktop to maintain a structured, organized appearance, switching to a **Fluid Grid** for mobile.

- **Grid:** A 12-column grid is used for desktop (1280px max-width). On tablet, this reduces to 8 columns, and 4 columns on mobile.
- **Rhythm:** An 8px base unit drives all spacing. This ensures mathematical harmony between components.
- **Margins:** Large outer margins on desktop (48px) provide "breathing room" that reinforces the premium, institutional feel. 
- **Sectioning:** Vertical spacing between major sections should be generous (stack-lg or 64px-80px) to prevent the information-dense environment from feeling cluttered.

## Elevation & Depth

Visual hierarchy is conveyed through **Tonal Layers and Soft Shadows**. The design avoids heavy skeuomorphism in favor of a clean, layered approach.

- **Surfaces:** Use white surfaces on light gray backgrounds to create natural depth.
- **Shadows:** Apply very subtle, highly diffused navy-tinted shadows (e.g., `rgba(0, 51, 102, 0.08)`) for floating elements like dropdowns and modal dialogs.
- **Outlines:** Use 1px soft gray borders (#E0E4E8) for cards and input fields to maintain structure without the visual weight of shadows.
- **Interactive Depth:** On hover, primary buttons should darken slightly, and cards should lift using a subtle shadow rather than a color change.

## Shapes

The shape language is **Soft (0.25rem)**. This slight rounding takes the "edge" off the institutional feel, making the UI feel modern and approachable without losing its professional rigor.

- **Buttons & Inputs:** Use the standard `rounded` (4px) setting.
- **Cards & Large Containers:** Use `rounded-lg` (8px) to soften the layout.
- **Avatars:** Circular (pill-shaped) to provide a organic contrast to the geometric grid.
- **Iconography:** Use line-based icons with a slightly rounded terminal to match the brand's sophisticated tone.

## Components

- **Buttons:** 
  - *Primary:* Solid Navy Blue with White text. Rectangular with 4px radius.
  - *Secondary:* Ghost style with Navy Blue border and text.
  - *Tertiary:* Gold text with no background, used for "Learn More" links.
- **Cards:** White background, 1px light gray border, 8px corner radius. Used for news items, faculty profiles, and course listings.
- **Input Fields:** 1px gray border, 4px radius. Focus state uses a 2px Navy Blue stroke with a soft Gold outer glow.
- **Chips/Badges:** Small, uppercase Inter font. Backgrounds should be light tints of Navy (for info) or Gold (for featured items).
- **Navigation:** Top-tier navigation should be clean with Navy text. The active state is indicated by a 3px Gold underline.
- **Academic Components:** Specialized components include "Fact Sheets" (styled tables), "Faculty Directories" (grid lists), and "Publication Citations" (italicized Inter text with Navy headings).