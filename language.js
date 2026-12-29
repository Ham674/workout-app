// Finds the words to show. The words themselves are all in text.js.
import { DECIMAL, LOCALE, NAMES, TEXT } from './text.js';

const forms = new Intl.PluralRules(LOCALE);

// t('setNumber', { n: 2 }) gives "Set 2". Where a text has forms for a number, n picks one.
export function t(key, values = {}) {
  let words = Object.hasOwn(TEXT, key) ? TEXT[key] : key;
  if (typeof words !== 'string') words = words[forms.select(values.n)] ?? words.other;
  return words.replace(/\{(\w+)\}/g, (all, name) => (Object.hasOwn(values, name) ? values[name] : all));
}

// The shown name of something saved, such as equipment or a label. The person's own words stay as they are.
export const nameOf = (group, saved) => (Object.hasOwn(NAMES[group], saved) ? NAMES[group][saved] : saved);

export const listOf = (parts) => parts.join(TEXT.comma);
export const showDecimal = (value) => String(value).replace('.', DECIMAL);
export const showDay = (date, options) => new Intl.DateTimeFormat(LOCALE, options).format(date);
export const compareNames = (a, b) => a.localeCompare(b, LOCALE, { sensitivity: 'base' });
