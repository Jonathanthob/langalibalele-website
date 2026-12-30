# Langalibalele Commuter Services: landing page

A one-page website for Langalibalele Commuter Services (LCS), a bus hire and commuter company in Pretoria and Soshanguve. Built by Yonatech.

It's a static site (plain HTML, CSS and JavaScript) with no build step.

```
index.html            the page
assets/css/styles.css styles
assets/js/main.js     interactions: quote form, menu, scroll effects
assets/img/           LCS photos and logo
assets/img/stock/     Unsplash stock photos (credits in CREDITS.txt)
```

## Live preview

https://jonathanthob.github.io/langalibalele-website/ (GitHub Pages, updates on every push to `main`).

## Preview locally

```
python3 -m http.server 8000
```

Then open http://localhost:8000/.

## Editing

When you change the CSS or JS, update the `?v=` tag on the two links in `index.html` so browsers load the new files.

The "How it works" film is not a video file. It is drawn in HTML and SVG inside `.film-stage` in `index.html`, styled in the "How it works" part of `styles.css`, and played by the timeline in `main.js` (search for "explainer film"). Each cue gives a start time and a length in seconds. To inspect a moment, open the browser console and run `lcsFilm.seek(12)` (pauses on second 12), then `lcsFilm.play()`.

The coach in the film comes from the supplied LCS bus image (`assets/img/file_0000000018a89211a4ed6bb358c5e7bd.png`, not loaded by the page). It was cut into `lcs-bus-1200.webp` and `lcs-bus-640.webp`, plus two wheel discs, `lcs-bus-wheel-rear.webp` and `lcs-bus-wheel-front.webp`, that turn as the bus drives. If the bus image changes, those four files need to be made again.

The "Our standards" cards have no photos. Each shows its standard at work in a small visual built in HTML: a permit card that gets stamped, a departures board that keeps time, a defect report that goes from logged to fixed, and an attendance card where a driver clocks in on the CRM system while depot staff clock in on a fingerprint pad. The times, routes, defects and crew names in them are illustrations, not real records. Behind the section a faint pattern of the moon-and-rays emblem drifts slowly, and two halftone dot fans from the logo sit in the open top-right and bottom-left corners (the same dots, glint and mouse swell as the photo section). They move only while the section is on screen and stay still for visitors who ask for reduced motion. `main.js` plays each card once as it scrolls into view (search for "Our standards"); resting the mouse on a card or tapping it plays it again. In the console, `lcsStandards.play(lcsStandards.cards[0])` replays the first card.

In "Join LCS", the three roles (bus drivers, mechanics and cleaners) are stops on a route, and choosing one prints an application pass for it. Ticking a document on the pass punches a hole in its stub, and once all are ticked the pass reads "Ready to apply". The ticks only help the visitor get ready; nothing is sent or stored. The Apply button opens an email with the role and the documents to attach (`applyUrl` in `main.js`). The documents each role needs are listed in `DOCS` in the "Join LCS" part of `main.js`. Without JavaScript, each stop shows its own description and Apply link.

The welcome intro plays every time the site is opened or reloaded. The logo builds from its own shapes, then the page opens through a circle centred on the moon. It lasts about 3 seconds, and any click, tap, key press or scroll skips it. Search engines don't get it, and a tab opened in the background holds it until the tab is shown. With reduced motion turned on, the logo simply fades in and out. The markup is the `.welcome` block at the top of `<body>` in `index.html`. A small script in `<head>` decides whether it shows. The styles are under "Welcome intro" in `styles.css`, and `main.js` runs the exit. The lettering comes from `logo-wordmark-light.webp`, cut from `logo-light.png`. A vector (SVG) logo from LCS would make it sharper on high-resolution screens.

"Ride with us" (the PUTCO commuter section) has the heading on the left and three rows on the right: fares and timetables (to PUTCO), compliments and complaints, and lost or stolen property. The complaints row opens an email from `mailTemplates` in `main.js`. Behind them, thin line shapes from the logo (orbit rings, the crescent moon and small dots) sit at the edges and turn slowly while the section is on screen; they stay still for visitors who ask for reduced motion. On tablets and phones they tuck into the corners and the moon is hidden.

The LCS contact details are `LCS` at the top of `main.js`: the phone number 079 697 5709 (also the WhatsApp line) and info@langalibalele.co.za. The same number and address are written into `index.html` (call links, menu, footer, privacy notice and the structured data in `<head>`), so change both together.

The quote form has two send buttons: "Send on WhatsApp" opens WhatsApp to 079 697 5709 and "Send by email" opens an email to info@, each filled in with the same request. A website without a server can't send to two places with one tap, so after the visitor uses one button it gets a tick, the other pulses gold, and a message asks them to send it that way too. Pressing Enter in a field sends it on WhatsApp. To get every quote by email without the second tap, a form service (such as Formspree or Web3Forms) would have to send it in the background; LCS would sign up with info@ for that.

The "Lost or stolen property" row opens a report form (`#report-dialog` in `index.html`; "Lost or stolen property" in `main.js`). It starts with a call band for anything that just happened, then asks for what is missing (a type and a description), the trip (date, time, where the person got on and off, fleet number, where they sat) and a name and cell number. Choosing "It was stolen" adds a police case number field; choosing a phone reminds them to give a number that still works. The report goes to WhatsApp on 079 697 5709 so it is seen quickly, and "Email it instead" sends the same report to info@.

After hours, from 18:00 to 08:00 South African time, the "Talk to us" button in the header becomes "Book a call with us" and the phone call button on phones becomes "Book a call". Instead of dialling, they open a form where the visitor picks a half-hour slot from 08:00 to 17:30 on the next day (or the same day, after midnight) and leaves a name and cell number. The booking reaches LCS by email, like the other forms. At 08:00 both buttons go back to calling. The clock is the office's, whatever the visitor's own time zone is. To see the evening version during the day, add `?preview=after-hours` to the address. The opening and closing hours are `OPEN` and `CLOSE` in the "After hours" part of `main.js`; the form is `#book-dialog` in `index.html`. Bookings are requests, not reserved slots: two people can pick the same time, so LCS confirms by calling. A booking service (such as Google Calendar appointment schedules, Calendly or Cal.com) would be needed to hide taken slots.

## Before launch

- Remove the `noindex` robots tag from `index.html`. It keeps the preview out of search results.
- Confirm the physical address with LCS (the phone number 079 697 5709 and info@langalibalele.co.za are confirmed).
- Make sure someone watches the WhatsApp line on 079 697 5709: quote requests and lost or stolen property reports arrive there.
- Confirm the office hours (08:00 to 18:00, every day) and who answers the after-hours call bookings.
- Get the PUTCO logo file from LCS, with permission to use it.
- Replace the stock photos with LCS's own photos when they're available.
