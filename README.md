# ocarina-site

The landing page for [Ocarina](https://github.com/VaibhavVishal07/Ocarina-Terminal),
a Mac terminal that keeps your agent working with the lid shut. It is served at
https://get-ocarina.vercel.app/.

A static page: `index.html`, plus `film.js` for the 3D laptop. Pushing to `main`
publishes it. To look at it locally, serve the folder, because browsers will not
load the laptop from a `file://` page:

```
python3 -m http.server 5396
```

<img src="docs/fold.jpg" alt="The top of the page: the headline, the download button, and Ocarina open on a laptop">

## The laptop

`src/film.js` is one Three.js scene. It opens the lid when the page loads, then the
scroll position plays the rest: the camera flies to the screen, the lid shuts, the
Mac switches off, everything comes back. The words
are ordinary HTML beside it. Without WebGL, or with Reduce Motion on, the same
words sit under a flat window instead.

| After changing | Run, with the site served on :5396 |
|---|---|
| `src/film.js` | `DEPS=<a node_modules with three and esbuild> tools/build.sh` |
| The app window | `OUT=<folder> node tools/screens.mjs`, then save `now`, `done`, `bare` and `blank` to `media/` as WebP, and again at 2048 wide as `-s` |
| The laptop's look | `OUT=<folder> node tools/stills.mjs`, then trim `shut` and `off` into `media/` |

## The window is drawn

The app window is HTML and CSS, in the `#win` template, and the page stamps it
out three times. One `--u` is one point in the real app, so sizes can be copied
from the Swift. Its glass is a real `backdrop-filter` over the blue behind it.

| Where | What it does |
|---|---|
| Top of the page | Shows the whole app, when the laptop can't be drawn |
| Features | Zooms to the pins, the tasks or the voice bar as you scroll |
| Settings | Moves the tabs and hides panels with the app's own switches |

When the app changes, check the window against it: tab rows, tasks, the voice
bar, shortcuts and the names of the settings.

## Download

Every Download button points at
`releases/latest/download/Ocarina-macOS-universal.zip`, so a release has to
carry a file with exactly that name.
