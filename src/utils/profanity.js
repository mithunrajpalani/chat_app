const BLOCKED_WORDS = [
  'badword',
  'fuck',
  'shit',
  'bitch',
  'asshole',
  'bastard',
  'cunt',
  'dick',
  'pussy',
  'scam',
  'spam',
  'abusive',
  'harassment',
  'vulgar'
];

/**
 * Checks if text contains any of the blocked words using word boundaries
 * @param {string} text
 * @returns {boolean}
 */
export function containsProfanity(text) {
  if (!text || typeof text !== 'string') return false;
  
  const normalized = text.toLowerCase();
  return BLOCKED_WORDS.some(word => {
    const regex = new RegExp(`\\b${word}\\b`, 'i');
    return regex.test(normalized);
  });
}
