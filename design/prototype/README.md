# Khaleej Careers website (front-end design build)

Static website. No build step needed.

## Run it
Open `index.html` in a browser, or serve the folder:

    npx serve .        # or: python3 -m http.server 8080

## Structure
- `index.html` page shell (header, footer, drawers)
- `css/styles.css` all styles (brand tokens at the top of the Khaleej Careers block)
- `js/intro.js` opening animation timing (runs before the page renders)
- `js/app.js` pages, routing (#jobs, #dashboard, ...), job data, filters, interactions
- `images/` photographs (free-to-use stock from Unsplash / Pexels) and the client logo files

## Notes
- Job listings, salaries, employers and plan prices are sample data for the design.
- Pages are routed with the URL hash, e.g. `index.html#jobs`, `#employers`, `#sign-in`.
- This is the approved front-end design. The production platform (accounts, CRM,
  payments, AI tools) is built on the agreed stack: Next.js, NestJS, PostgreSQL on AWS.

## Arabic
- The English/العربية button in the top bar switches language and right-to-left layout; the choice is remembered in the browser.
- Translations live in `js/app.js` (the `AR` dictionary near the top). They are a first draft: have a native Arabic speaker review them before launch.
- Company names and salary figures stay in Latin script.
