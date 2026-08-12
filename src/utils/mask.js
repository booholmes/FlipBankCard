const DOT = '•';

export const PLACEHOLDERS = {
  name: 'Your name',
  expiry: 'MM / YY',
};

export const digitsFor = (isAmex) => (isAmex ? 15 : 16);
export const cvcDigitsFor = (isAmex) => (isAmex ? 4 : 3);

/**
 * 26 characters, from ISO/IEC 7813 — the standard that defines what a card's
 * magnetic stripe holds. Track 1, format B gives the name field 2 to 26
 * characters, which is why a bank truncates a long name when it embosses the
 * card rather than shrinking the type. Capping the input at the same number
 * means the preview cannot show a name the physical card could not carry.
 */
export const NAME_MAX_LENGTH = 26;

export const isAmexNumber = (digits) => /^3[47]/.test(digits);
const isGroupEnd = (index, isAmex) =>
  isAmex ? index === 3 || index === 9 : (index + 1) % 4 === 0;

export function groupNumber(value, isAmex = false) {
  const shown = value.slice(0, digitsFor(isAmex));
  let result = '';

  for (let i = 0; i < shown.length; i += 1) {
    result += shown[i];
    if (isGroupEnd(i, isAmex) && i < shown.length - 1) {
      result += ' ';
    }
  }

  return result;
}

export function maskedNumber(count, isAmex = false) {
  const max = digitsFor(isAmex);
  return groupNumber(DOT.repeat(count ? Math.min(count, max) : max), isAmex);
}

export function maskedCvc(count, isAmex = false) {
  const max = cvcDigitsFor(isAmex);
  return DOT.repeat(count ? Math.min(count, max) : max);
}

const SLOT = '0';

export const asSegments = (value) =>
  typeof value === 'string'
    ? { filled: value, remaining: '' }
    : { filled: '', remaining: '', ...value };

export function splitNumber(digits, isAmex = false) {
  const max = digitsFor(isAmex);
  const typed = digits.slice(0, max);
  const grouped = groupNumber(typed + SLOT.repeat(max - typed.length), isAmex);

  let seen = 0;
  let splitAt = 0;
  while (splitAt < grouped.length && seen < typed.length) {
    if (grouped[splitAt] !== ' ') {
      seen += 1;
    }
    splitAt += 1;
  }

  return { filled: grouped.slice(0, splitAt), remaining: grouped.slice(splitAt) };
}

export function splitCvc(digits, isAmex = false) {
  const max = cvcDigitsFor(isAmex);
  const typed = digits.slice(0, max);
  return { filled: typed, remaining: SLOT.repeat(max - typed.length) };
}

export function splitExpiry(digits) {
  const typed = digits.slice(0, 4);
  let text = '';
  let splitAt = 0;
  let used = 0;

  for (let i = 0; i < PLACEHOLDERS.expiry.length; i += 1) {
    const char = PLACEHOLDERS.expiry[i];
    const isSlot = char === 'M' || char === 'Y';

    if (isSlot && used < typed.length) {
      text += typed[used];
      used += 1;
      splitAt = text.length;
    } else {
      text += char;
    }
  }

  return { filled: text.slice(0, splitAt), remaining: text.slice(splitAt) };
}

export function sanitizeExpiryDigits(raw) {
  let digits = raw.replace(/\D/g, '');
  if (!digits) {
    return '';
  }

  if (digits[0] > '1') {
    digits = `0${digits}`;
  }

  const month = digits.slice(0, 2);
  if (month.length === 2 && (month === '00' || Number(month) > 12)) {
    return digits[0];
  }

  return digits.slice(0, 4);
}


export function formatExpiryInput(digits) {
  if (digits.length < 2) {
    return digits;
  }
  return `${digits.slice(0, 2)} / ${digits.slice(2)}`;
}

export function formatCardHolderName(text) {
  return text
    .replace(/\s+/g, ' ')
    .split(' ')
    .map((word) => (word ? word.charAt(0).toUpperCase() + word.slice(1) : ''))
    .join(' ');
}
