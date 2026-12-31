/**
 * Meetiva design-system rule.
 *
 * Enforces the two objectively checkable principles:
 *  - 8-point grid: layout spacing (padding, margin, gap, space-x/y) must resolve
 *    to a multiple of 8px
 *  - type scale: font sizes must come from the --text-* scale
 *
 * Out of scope (deliberately): border widths, absolute positioning, icon
 * sizes, radii, colours, and clamp() display sizes.
 */

// Tailwind v4 default --spacing is 0.25rem = 4px per step.
const STEP_BASE = 4;
const GRID = 8;

// Actual layout-spacing utilities only (not border widths, not positioning).
const SPACING_RE =
  /^(p|m|gap|space)-(?:t|r|b|l|x|y)?-(.+)$/;

// font-size utilities only.
const FONT_RE = /^text-(.+)$/;

// Font sizes that exist on the scale.
const FONT_SIZES = new Set([
  'xs', 'sm', 'md', 'base', 'lg', 'xl', '2xl', '3xl',
  'display', 'display-s', 'section', 'lead', 'title', 'page', 'stat',
]);

// text-* utilities that are colours, not font sizes.
const FONT_COLORS = new Set([
  'ink', 'ink-2', 'muted', 'accent', 'accent-hi', 'accent-ink',
  'paper', 'paper-2', 'paper-3', 'rule', 'rule-2',
  'error', 'success', 'focus', 'white', 'black', 'current', 'inherit',
]);

// text-* utilities that are alignment / wrap / decoration, not font size.
const TEXT_ALIGN = new Set([
  'left', 'center', 'right', 'justify', 'start', 'end',
  'balance', 'pretty', 'ellipsis', 'truncate', 'wrap', 'nowrap',
]);

/** Resolve a Tailwind spacing value to px, or null when it can't be measured. */
function spacingPx(value) {
  if (['px', 'full', 'auto', 'none', 'inherit'].includes(value)) return null;

  const bracket = value.match(/^\[(.+)\]$/);
  if (bracket) {
    const raw = bracket[1];
    // Token references and computed values are trusted.
    if (/var\(|calc\(|clamp\(|min\(|max\(|%/.test(raw)) return null;
    const match = raw.match(/^(-?[\d.]+)(px|rem)$/);
    if (!match) return null;
    const n = parseFloat(match[1]);
    return match[2] === 'rem' ? n * 16 : n;
  }

  const step = parseFloat(value);
  if (Number.isNaN(step)) return null;
  return step * STEP_BASE;
}

/** Pull every class string out of a node, including cn('...') calls. */
function classStrings(node) {
  const out = [];
  const visit = (n) => {
    if (!n || typeof n !== 'object') return;
    if (n.type === 'Literal' && typeof n.value === 'string') {
      out.push(n.value);
      return;
    }
    if (n.type === 'TemplateLiteral' && n.expressions.length === 0) {
      out.push(n.quasis[0].value.cooked);
      return;
    }
    if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === 'cn') {
      n.arguments.forEach(visit);
      return;
    }
    if (n.type === 'ConditionalExpression') {
      visit(n.consequent);
      visit(n.alternate);
    }
  };
  visit(node);
  return out;
}

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Enforce the 8-point spacing grid and the Meetiva type scale on Tailwind classes.',
    },
    schema: [],
    messages: {
      offGrid: "'{{cls}}' is {{px}}px — layout spacing must be a multiple of 8.",
      offScale: "'{{cls}}' is not on the type scale — use a text-* scale step or var(--text-*).",
    },
  },

  create(context) {
    const check = (node) => {
      for (const classes of classStrings(node)) {
        for (const cls of classes.split(/\s+/).filter(Boolean)) {
          const spacing = cls.match(SPACING_RE);
          if (spacing) {
            const px = spacingPx(spacing[2]);
            if (px !== null && Math.abs(px) % GRID !== 0) {
              context.report({
                node,
                messageId: 'offGrid',
                data: { cls, px: Math.abs(px) },
              });
            }
            continue;
          }

          const font = cls.match(FONT_RE);
          if (font) {
            const name = font[1];
            // text-[var(--color-*)] are colours, not font sizes.
            if (name.includes('var(--color-')) continue;
            if (TEXT_ALIGN.has(name) || FONT_COLORS.has(name)) continue;
            const base = name.split('/')[0];
            if (base.startsWith('[')) {
              // Responsive/computed sizes are trusted.
              if (base.includes('var(--text-') || base.includes('clamp(') || base.includes('calc(')) {
                continue;
              }
              // Arbitrary fixed font sizes must reference the type scale.
              context.report({
                node,
                messageId: 'offScale',
                data: { cls },
              });
              continue;
            }
            if (!FONT_SIZES.has(base)) {
              context.report({
                node,
                messageId: 'offScale',
                data: { cls },
              });
            }
          }
        }
      }
    };

    return {
      JSXAttribute(node) {
        if (node.name.type !== 'JSXIdentifier' || node.name.name !== 'className') return;
        check(node.value);
      },
      CallExpression(node) {
        if (node.callee.type !== 'Identifier' || node.callee.name !== 'cn') return;
        node.arguments.forEach(check);
      },
    };
  },
};
