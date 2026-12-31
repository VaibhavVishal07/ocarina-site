# ocarina-site

The landing page for [Ocarina](https://github.com/VaibhavVishal07/Ocarina-Terminal),
a friendly Mac terminal for coding agents. It is served at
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
scroll position plays the rest. Each feature is three or four words of HTML, set as
large as the window allows behind the laptop, and the laptop slides aside to leave
them room. To change the words, edit the `.say` lines in `index.html`; `data-from`
and `data-to` are scroll positions in screens. Without WebGL, or with Reduce Motion
on, the same lines sit under a flat window instead.

| After changing | Run, with the site served on :5396 |
|---|---|
| `src/film.js` | `DEPS=<a node_modules with three and esbuild> tools/build.sh` |
| The app window | `OUT=<folder> node tools/screens.mjs`, then save `now`, `done`, `bare`, `blank` and `voice` to `media/` as WebP, and again at 2048 wide as `-s` |
| The laptop's look | `OUT=<folder> node tools/stills.mjs`, then trim `shut` into `media/` |

## The window is drawn

The app window is HTML and CSS, in the `#win` template. The laptop's screen is a
photograph of it, and it is shown as it is when the laptop can't be drawn. One `--u`
is one point in the real app, so sizes can be copied from the Swift.

When the app changes, check the window against it: tab rows, tasks, the voice
bar, shortcuts and the names of the settings.

## Download

Every Download button points at
`releases/latest/download/Ocarina-macOS-universal.zip`, so a release has to
carry a file with exactly that name.
