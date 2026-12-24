# Phone check

Drives headless Chrome as a phone (phone size, touch, mobile browser identity, slowed CPU)
and reports errors, frame rate and screenshots. Node built-ins only, nothing to install.
Needs Chrome at `C:/Program Files/Google/Chrome/Application/chrome.exe` (path is in `lib.mjs`).

Run from this folder. Output folders are created where you point them; keep them out of the repo.

| Script | What it answers | Example |
|---|---|---|
| `settle.mjs` | After finger scrolls of uneven length, does the home page ever rest with text cut off? Then taps every menu word. | `node settle.mjs https://melvinchirag.com ../../.phone-out/a 390 664` |
| `audit.mjs` | Screenshot of every hero frame, the Contact section and each page, top and scrolled. | `node audit.mjs http://127.0.0.1:4188 ../../.phone-out/b` |
| `guard.mjs` | With the CPU slowed 20x, does the quality guard lower the canvas resolution, with no errors? | `node guard.mjs http://127.0.0.1:4188/ ../../.phone-out/c 20` |
| `touch.mjs` | Does a finger drag scroll the page from every height of the screen? | `node touch.mjs https://melvinchirag.com ../../.phone-out/d` |
| `menu.mjs` | The phone CM menu (top right): closed, open, every word, tap outside, Escape; add `modes` for reduced motion and no WebGL. | `node menu.mjs http://127.0.0.1:4191 ../../.phone-out/e 390 664 9391 modes` |
| `menu-desktop.mjs` | At 1440x900, is the desktop row and island menu still there and does it navigate? Optional second address to compare geometry. | `node menu-desktop.mjs http://127.0.0.1:4191 ../../.phone-out/f https://melvinchirag.com` |
| `sizes.mjs` | Every page at every size, upright, sideways and one computer size: pictures plus a measured list (too wide, cut off, under 11px, under 44px to tap, faint, console errors). Name sizes and pages to go faster: three sizes of one page take about a minute. | `node sizes.mjs http://127.0.0.1:4188 ../../.phone-out/g 320x568,844x390 work,about` |
| `same-on-computer.mjs` | Did a phone change move anything on a computer? Compares every element of two builds. | `node same-on-computer.mjs http://127.0.0.1:4190 http://127.0.0.1:4188` |
| `turn.mjs` | Turning the phone on each Home stop, and every page with reduced motion. | `node turn.mjs http://127.0.0.1:4188 ../../.phone-out/h` |
| `first-frames.mjs` | Is Home ever drawn before its stops are in place? Watches every frame of a load, a reload and a return to Home; fails if two stops are on screen at once. | `node first-frames.mjs http://127.0.0.1:4188 ../../.phone-out/i` |
| `browser-bar.mjs` | With a faked browser bar: do the page dots land on their stops, does the page stay put and does the background keep its size when the bar hides? | `node browser-bar.mjs http://127.0.0.1:4188` |

## On a real phone (phone plan step 5; only a person can do this)

Five minutes, on an iPhone in Safari and any Android in Chrome:

1. Home: scroll with a thumb to the end. Does it feel smooth, does each card stop where you can read it?
2. Turn the phone sideways on Projects, then back. Still on Projects? Anything under the notch?
3. Contact: tap a field. The page must not zoom in; the keyboard must not hide the field.
4. Tap CM, open each page, scroll to the bottom, tap a footer link.
5. Open the site from a link inside Instagram or LinkedIn. Same as in the browser?

Sizes worth running: 390x664 (an iPhone with Safari's bars showing: the real visible height),
360x640 (small Android), 390x844 (bars hidden).

Limits: this is Chrome on a laptop GPU. It does not prove Safari behaviour or real phone speed.
In `settle.mjs` the "cut off" lines that name the project cards on The Present are the carousel
peeking by design, not a fault.
