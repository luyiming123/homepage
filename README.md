# Academic Homepage (`luyiming123.github.io/homepage`)

Minimalist academic homepage built with [Astro](https://astro.build/) and deployed to GitHub Pages via GitHub Actions.

## Local Development

```powershell
npm install
npm run dev      # Start local dev server at http://localhost:4321/homepage/
npm run check    # Run Astro & TypeScript diagnostics
npm run build    # Build static output into ./dist
npm run preview  # Preview the built site locally
```

## Updating Content

All content is managed through typed modules under `src/data/`:

- `src/data/profile.ts` — Name, affiliation, email, bio paragraphs, and external links (uncomment `cvUrl` after placing `public/cv.pdf` to show `[CV]`).
- `src/data/interests.ts` — Research interest overview and topics.
- `src/data/notes.ts` — Expository notes and blog writing entries with expandable `[summary]` boxes.
- `src/data/publications.ts` — Publications and preprints (follows the commented example schema).
- `src/data/projects.ts` — Coursework or software projects (the `Projects` section appears automatically when non-empty).

## Deployment

Pushing to `main` triggers `.github/workflows/deploy.yml` to build and publish `./dist` to GitHub Pages.

In the GitHub repository settings, ensure **Settings -> Pages -> Build and deployment -> Source** is set to **GitHub Actions**.
