/**
 * What counts as a phone, in one place.
 *
 * Upright: anything under 768px wide, as always. Sideways (2026-12-24, phone
 * plan step 3): a big phone turned on its side is 844 to 956px wide, so by width
 * alone it was given the computer layout, squeezed into 390px of height: the menu
 * sat on the name and the intro ran off the bottom. So a touch screen under 500px
 * tall is a phone too, up to 1023px wide. `pointer: coarse` keeps computers out:
 * a short, wide laptop window still gets the computer layout.
 *
 * index.css uses the same two conditions (the `md` variant and the phone
 * blocks). Change them together.
 */
import { useEffect, useState } from 'react'

export const PHONE_QUERY = '(max-width: 767px), (max-width: 1023px) and (max-height: 499px) and (pointer: coarse)'

/** True on a phone, upright or sideways. Read live, so turning the phone is followed. */
export function isPhoneScreen(): boolean {
  return typeof matchMedia !== 'undefined' && matchMedia(PHONE_QUERY).matches
}

/** isPhoneScreen for React: re-renders when the answer changes. */
export function useIsPhone(): boolean {
  const [phone, setPhone] = useState(isPhoneScreen)
  useEffect(() => {
    const mq = matchMedia(PHONE_QUERY)
    const on = () => setPhone(mq.matches)
    mq.addEventListener('change', on)
    on()
    return () => mq.removeEventListener('change', on)
  }, [])
  return phone
}
