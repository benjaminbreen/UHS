/** The one cast-shadow colour: scripts/art/shadows.py SHADE, which the baked
 * tree, prop and building shadows use, so runtime casts match them. */
export const SHADOW = [32, 34, 84] as const;
export const SHADOW_HEX = (SHADOW[0] << 16) | (SHADOW[1] << 8) | SHADOW[2];
/** Darker contact footing under wheels, shoes and walls: scripts/art/shadows.py CONTACT. */
export const SHADOW_CONTACT = [30, 28, 62] as const;
export const SHADOW_CONTACT_HEX =
  (SHADOW_CONTACT[0] << 16) | (SHADOW_CONTACT[1] << 8) | SHADOW_CONTACT[2];
/** Casts on lying snow, as a fill tint: at the baked casts' ~0.35 alpha it
 * puts Haunted Chocolatier's saturated blue (about 150, 180, 245) on white snow. */
export const SNOW_SHADOW = 0x0046ea;
