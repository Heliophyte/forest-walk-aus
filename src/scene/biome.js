// ============================================================================
// the forest being built, known before any of the scene's modules load: they are built for it, as for the tier
// ============================================================================
// 'ash', the default: a Mountain Ash gully of the Victorian ranges, an invented place. Giant pale gums with their bark
// in ribbons, tree ferns under them, wattle in flower, on a misty winter morning. 'north': the autumn forest of
// conifers and maples this project was forked from, kept only as a check: a change to the shared machinery must
// leave it exactly as it was (scripts/shots.cjs --biome north against scripts/north-v13.json). Whatever differs
// between the two reads ASH: a value here, a branch in the generator, a piece of shader text left in or out (so
// north's shaders stay the text they were).
// localStorage.forestBiome names the forest (any build); nothing sets it yet but the capture tool.
const BIOMES = ['ash', 'north'];
const kept = (() => {
  try {
    return localStorage.forestBiome;
  } catch {
    return undefined; // storage blocked, or no browser (math.js runs without one): the default
  }
})();
export const BIOME = BIOMES.includes(kept) ? kept : 'ash';
export const ASH = BIOME === 'ash';
