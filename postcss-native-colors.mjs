/**
 * Adapts HeroUI's theme to NativeScript, which parses oklch()/color-mix() itself:
 * - `.dark` / `[data-theme="dark"]` becomes `.ns-dark`, the class set on the root view.
 * - `:root` variables mixed from one the dark theme overrides are re-declared
 *   under `.ns-dark`, as core resolves them where they're declared.
 * - Opacity modifiers (`border-separator/50`) get a `--separator-mix-50`
 *   variable, re-declared in dark like the rest; inline they keep the light color.
 */

const DARK = /^(\.dark|\[data-theme=["']?dark["']?\])$/;
const TOKEN_MIX = /color-mix\(in ([a-z]+),\s*var\((--[\w-]+)\)\s+([\d.]+)%,\s*transparent\)/g;
const VAR_REF = /var\((--[\w-]+)/g;
// @nativescript/tailwind has already turned `:root` into these.
const ROOT = new Set([':root', '.ns-root', '.ns-modal']);

/** @returns {import('postcss').Plugin} */
export function nativeColors() {
  return {
    postcssPlugin: 'native-colors',
    OnceExit(root) {
      const rootRules = [];
      const darkRules = [];
      root.walkRules((rule) => {
        const parts = rule.selector.split(',').map((s) => s.trim());
        if (parts.some((s) => DARK.test(s))) {
          rule.selector = '.ns-dark';
          darkRules.push(rule);
        } else if (parts.some((s) => ROOT.has(s))) {
          rootRules.push(rule);
        }
      });
      if (!rootRules.length) return;
      opacityModifiers(root, rootRules[0]);
      if (darkRules.length) redeclareDerived(rootRules, darkRules);
    },
  };
}
nativeColors.postcss = true;

function opacityModifiers(root, rootRule) {
  const mixes = new Map();
  root.walkDecls((decl) => {
    if (decl.prop.startsWith('--') || !decl.value.includes('color-mix(')) return;
    decl.value = decl.value.replace(TOKEN_MIX, (_, space, token, percent) => {
      const name = `${token}-mix-${percent.replace('.', '_')}`;
      mixes.set(name, `color-mix(in ${space}, var(${token}) ${percent}%, transparent)`);
      return `var(${name})`;
    });
  });
  for (const [prop, value] of mixes) rootRule.append({ prop, value });
}

function redeclareDerived(rootRules, darkRules) {
  const rootVars = new Map();
  for (const rule of rootRules) {
    rule.each((node) => node.type === 'decl' && node.prop.startsWith('--') && rootVars.set(node.prop, node.value));
  }
  const changed = new Set();
  for (const rule of darkRules) {
    rule.each((node) => node.type === 'decl' && node.prop.startsWith('--') && changed.add(node.prop));
  }
  const target = darkRules[darkRules.length - 1];
  let added = true;
  while (added) {
    added = false;
    for (const [prop, value] of rootVars) {
      if (changed.has(prop)) continue;
      if ([...value.matchAll(VAR_REF)].some(([, ref]) => changed.has(ref))) {
        target.append({ prop, value });
        changed.add(prop);
        added = true;
      }
    }
  }
}
