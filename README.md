# Zoner

A minimal time-zone planner for setting up calls across the world. It's a web app with no dependencies and no build step, and you can install it (PWA).

- Add up to 6 places, rename them (e.g. "Sarah – SF"), remove them, or choose which one is home.
- Drag across any bar, or use ← → (⇧ for an hour), to move through the day. Every place updates together.
- Colours: green is working hours, sand is "will take a call", dark is night. You can change both ranges in Settings.
- **Best times** lists the windows where everyone is within calling hours, ranked by who has the least painful time. If no window works, it shows the least painful option.
- Daylight saving (US DST, BST, EU summer time, southern hemisphere) is resolved for the exact date you're viewing. A note warns when clocks change in the next 6 weeks.
- **Copy times** copies a plain-text summary with a UTC reference. **Add to calendar** creates an `.ics` file pinned to UTC, so the invite always lands at the right moment.

## Run locally

```bash
python3 -m http.server 5173
```

Then open http://localhost:5173.

## Put it on your iPhone

Host the folder anywhere with HTTPS (GitHub Pages, Netlify, Cloudflare Pages). Open the URL in Safari, then choose Share → Add to Home Screen. Once installed it works offline.
