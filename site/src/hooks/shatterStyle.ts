/* ============================================================================
 * shatterStyle.ts: how the big mask comes apart, switchable on preview links
 * ----------------------------------------------------------------------------
 * Stage 3, 2026-11-29. Melvin: "the way the mask explodes is not cool enough, it
 * needs to be way cooler ... it needs to hook the viewer." Three styles are
 * built side by side so he can pick one; the others are then deleted.
 *   shock  a ring starts between the eyes and the face lifts off in its wake
 *   peel   the face unwinds into ribbons, from the edges inward
 *   glass  the face cracks into shards that hang for a beat, then fly
 * The public site always gets DEFAULT. Preview: the Shatter button, or
 * ?shatter=shock|peel|glass. Read every frame by MaskField and DesktopTrio.
 * ========================================================================= */

import { isPreview } from '../boxStyle'

export const SHATTER_STYLES = ['shock', 'peel', 'glass'] as const
export type ShatterStyle = (typeof SHATTER_STYLES)[number]

const KEY = 'melvin:shatter'
const DEFAULT: ShatterStyle = 'shock'
const valid = (v: string | null): v is ShatterStyle => SHATTER_STYLES.includes(v as ShatterStyle)

function initial(): ShatterStyle {
  if (!isPreview || typeof location === 'undefined') return DEFAULT
  const asked = new URLSearchParams(location.search).get('shatter')
  if (valid(asked)) return asked
  try {
    const saved = sessionStorage.getItem(KEY)
    if (valid(saved)) return saved
  } catch {
    /* private window: use the default */
  }
  return DEFAULT
}

/** Live value. `index` is what the shader takes (0, 1, 2). */
export const shatterStyle = { name: initial(), index: 0 }
shatterStyle.index = SHATTER_STYLES.indexOf(shatterStyle.name)

export function setShatterStyle(name: ShatterStyle) {
  shatterStyle.name = name
  shatterStyle.index = SHATTER_STYLES.indexOf(name)
  try {
    sessionStorage.setItem(KEY, name)
  } catch {
    /* not remembered, still applied */
  }
}
