import { useState } from 'react'
import { BOX_STYLES, isPreview, setBoxStyle, type BoxStyle } from '../boxStyle'
import { SHATTER_STYLES, setShatterStyle, shatterStyle, type ShatterStyle } from '../hooks/shatterStyle'

const NAMES: Record<BoxStyle, string> = { glass: 'Liquid', smoke: 'Smoke', veil: 'Veil', frost: 'Frost' }
const SHATTER_NAMES: Record<ShatterStyle, string> = { shock: 'Shockwave', peel: 'Peel', glass: 'Glass break' }

/** Preview links only: tap to cycle the material of the text boxes, and how the
 *  big mask comes apart (stage 3: Melvin picks one, the others get deleted). */
export function BoxSwitch() {
  const [style, setStyle] = useState(() => document.documentElement.dataset.box as BoxStyle)
  const [shatter, setShatter] = useState<ShatterStyle>(shatterStyle.name)
  if (!isPreview) return null
  const next = BOX_STYLES[(BOX_STYLES.indexOf(style) + 1) % BOX_STYLES.length]
  const nextShatter = SHATTER_STYLES[(SHATTER_STYLES.indexOf(shatter) + 1) % SHATTER_STYLES.length]
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setShatterStyle(nextShatter)
          setShatter(nextShatter)
        }}
        aria-label={`Shatter style: ${SHATTER_NAMES[shatter]}. Switch to ${SHATTER_NAMES[nextShatter]}.`}
        className="box-switch shatter-switch"
      >
        Shatter: {SHATTER_NAMES[shatter]}
      </button>
      <button
        type="button"
        onClick={() => {
          setBoxStyle(next)
          setStyle(next)
        }}
        aria-label={`Box style: ${NAMES[style]}. Switch to ${NAMES[next]}.`}
        className="box-switch"
      >
        Box: {NAMES[style]}
      </button>
    </>
  )
}
