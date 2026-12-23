// Vendored from re2js 2.12.0 (build/index.js, see re2js.LICENSE).
// RE2 avoids backtracking on arbitrary page URLs and imported expressions.
import { RE2JS } from './re2js.js';

export function patternSetting(value) {
  return {
    scope: 'advanced',
    mode: value.mode,
    text: String(value.text ?? '').trim(),
    includeQuery: value.includeQuery === true,
    includeHash: value.includeHash === true,
    ignoreCase: value.ignoreCase === true,
  };
}

// Wildcards cover the entire target. Only * is special, so ? can start a literal query.
function compile(rule) {
  if (!['wildcard', 'regex'].includes(rule.mode) || !rule.text || rule.text.length > 512) return null;
  try {
    const source = rule.mode === 'regex' ? rule.text
      : '^' + rule.text.split(/\*+/).map((part) => RE2JS.quote(part)).join('.*') + '$';
    const regex = RE2JS.compile(source, rule.ignoreCase ? RE2JS.CASE_INSENSITIVE : 0);
    return regex.programSize() <= 4096 ? regex : null;
  } catch {
    return null;
  }
}

const compiled = new WeakMap();
function expression(rule) {
  if (!compiled.has(rule)) compiled.set(rule, compile(rule));
  return compiled.get(rule);
}

export const validPattern = (rule) => !!expression(rule);

export function patternMatches(rule, bookmarkUrl, pageUrl) {
  try {
    const page = new URL(pageUrl);
    const host = (u) => u.host.replace(/^www\./, '');
    if (!/^https?:$/.test(page.protocol) || host(page) !== host(new URL(bookmarkUrl))) return false;
    const target = page.pathname + (rule.includeQuery ? page.search : '') + (rule.includeHash ? page.hash : '');
    return expression(rule)?.test(target) ?? false;
  } catch {
    return false;
  }
}
