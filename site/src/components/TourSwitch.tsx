import { isPreview } from '../boxStyle'
import { startTourTake } from '../hooks/heroTour'

/** Preview links only: start one recorded take of the hero (hooks/heroTour.ts).
 *  Never shown on melvinchirag.com. */
export function TourSwitch() {
  if (!isPreview) return null
  return (
    <button type="button" onClick={startTourTake} aria-label="Play the hero by itself, from the opening, for recording" className="box-switch tour-switch">
      Tour
    </button>
  )
}
