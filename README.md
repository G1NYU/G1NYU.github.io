# William Gaugirard

[Portfolio and bilingual CV](https://g1nyu.github.io/cv/) · [TSUGI gallery](https://g1nyu.github.io/cv/#tsugi)

GitHub Pages serves the static files in `cv/`. The root page redirects there. The French and English CV, print layout and portfolio content live in the HTML, CSS and JavaScript. The gallery links open the original images when JavaScript is unavailable.

## Updating the controls

The browser loads the compiled files in `cv/assets/ui/`. After changing `_ui/`, rebuild and commit the generated files alongside the source. Use Node 24, npm and system tar. The first build fetches a pinned Liquid Glass archive from GitHub and checks its SHA-256 digest. The tests use an installed Chrome browser. Set `CHROME_PATH` for another Chromium executable.

```sh
cd _ui
npm ci --ignore-scripts
npm run build
npm test
```

## Design and assets

- The [Skill Index](https://github.com/G1NYU/skill-index) links to [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass/tree/eb79ea775ff7f099145a2731c4468dc756337fbf) and the [Motion Design skill](https://github.com/LottieFiles/motion-design-skill/tree/d77a9fc8cb371cab1ba5420df5bfd232cd14c9bb). The navigation, project heading and screenshot controls use the glass components. The gallery moves the selected window to the front and respects reduced motion.
- The circular theme transition adapts [Magic UI’s Animated Theme Toggler](https://github.com/magicuidesign/magicui/blob/1b6ac353c02eaff318a263b5a1a8dedd2f2c4b40/apps/www/registry/magicui/animated-theme-toggler.tsx). Third-party licenses are in `cv/assets/ui/`. The Feather license is in `cv/cv.css`.
- William supplied the TSUGI Home, Movies & TV and Reader captures. The [Music screenshot](https://github.com/G1NYU/TSUGI/blob/e98b20a9640176677442f187b17e94027d15528c/branding/readme/screenshots/music-discover-current.jpg) and [white logo](https://github.com/G1NYU/TSUGI/blob/e98b20a9640176677442f187b17e94027d15528c/branding/PNG/Logo-White-%28No-BG%29.png) come from the TSUGI repository. The app’s links point to its [website](https://g1nyu.github.io/TSUGI/), [releases](https://github.com/G1NYU/TSUGI/releases/latest) and [source](https://github.com/G1NYU/TSUGI).
