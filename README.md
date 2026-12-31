# ocarina-site

The landing page for [Ocarina](https://github.com/VaibhavVishal07/Ocarina-Terminal),
a macOS terminal you do not have to learn. It is served at
https://get-ocarina.vercel.app/.

One static file with no build step. Open `index.html` in a browser and that is
the site. Pushing to `main` publishes it.

<img src="docs/fold.jpg" alt="The top of the page: the headline, the download button, the Ocarina name in dots, and the app window">

## The window is drawn

The app window is HTML and CSS, in the `#win` template, and the page stamps it
out three times. One `--u` is one point in the real app, so sizes can be copied
from the Swift. Its glass is a real `backdrop-filter` over the blue behind it.

| Where | What it does |
|---|---|
| Top of the page | Shows the whole app |
| Features | Zooms to the pins, the tasks or the voice bar as you scroll |
| Settings | Moves the tabs and hides panels with the app's own switches |

When the app changes, check the window against it: tab rows, tasks, the voice
bar, shortcuts and the names of the settings.

## Download

Every Download button points at
`releases/latest/download/Ocarina-macOS-universal.zip`, so a release has to
carry a file with exactly that name.
