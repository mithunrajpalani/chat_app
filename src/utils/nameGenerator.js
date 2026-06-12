const ADJECTIVES = [
  'Shadow', 'Silent', 'Dark', 'Mystery', 'Golden', 'Crimson', 'Frost',
  'Lunar', 'Solar', 'Neon', 'Ghost', 'Secret', 'Hidden', 'Swift',
  'Lone', 'Wild', 'Cosmic', 'Zenith', 'Viper', 'Silver', 'Iron'
];

const ANIMALS = [
  'Fox', 'Moon', 'Tiger', 'Wolf', 'Panda', 'Eagle', 'Hawk', 'Raven',
  'Bear', 'Leopard', 'Panther', 'Dragon', 'Owl', 'Lion', 'Coyote',
  'Phoenix', 'Lynx', 'Cheetah', 'Falcon', 'Jaguar', 'Viper'
];

/**
 * Generates a single random nickname matching AdjectiveAnimal_XXXX pattern.
 * @returns {string}
 */
export function generateSingleNickname() {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const animal = ANIMALS[Math.floor(Math.random() * ANIMALS.length)];
  const num = Math.floor(1000 + Math.random() * 9000); // 4 digit number
  return `${adj}${animal}_${num}`;
}

/**
 * Generates an array of unique preset nickname suggestions.
 * @param {number} count - Number of suggestions to generate
 * @returns {string[]}
 */
export function generateNicknamePresets(count = 5) {
  const presets = new Set();
  while (presets.size < count) {
    presets.add(generateSingleNickname());
  }
  return Array.from(presets);
}
