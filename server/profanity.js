// Dictionary of blocked words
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
 * Checks if a string contains any of the blocked words using word boundaries
 * to prevent false positives (e.g., "classic" matching "ass").
 * @param {string} text - The input text to check
 * @returns {boolean} - True if profanity is found, false otherwise
 */
export function containsProfanity(text) {
  if (!text || typeof text !== 'string') return false;
  
  const normalized = text.toLowerCase();
  return BLOCKED_WORDS.some(word => {
    // \b matches word boundaries
    const regex = new RegExp(`\\b${word}\\b`, 'i');
    return regex.test(normalized);
  });
}
