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

## Homepage Studio

On Windows double-click `studio.cmd`. On other platforms run `npm ci` once, then `npm run studio`. Open <http://127.0.0.1:4174/> and leave the terminal running. Close it or press Ctrl+C when finished. The editor runs locally and is excluded from the published site.

- Edit Profile, Interests, Notes, Publications, Projects and Contact. Switch between desktop and mobile widths to preview the current draft using the site's Astro template.
- Drag sections in Layout or use the arrows. The navigation follows the same order. An empty Projects section stays hidden.
- With blog sync enabled, Notes combines up to five entries from the blog and your curated list. Match a blog post URL to override its entry. Disable sync to control the full list and order.
- Save or Ctrl+S writes `src/data/homepage.json` locally. Unsaved edits are kept in memory. Upload a JPEG, PNG, WebP or PDF up to 16 MB. Published files in `public/studio-media/` remain public even after replacing a photo or removing a CV link.
- Publish to GitHub saves, validates, builds and pushes the content and referenced uploads to `origin/main` using your local Git credentials. The deployment link shows the subsequent GitHub Actions run. Other tracked edits, staged files or diverging Git history must be resolved first. If a push fails, correct the connection and try again.

The schema is in `src/data/schema.mjs`. To edit manually update `src/data/homepage.json` and reload Studio.

## Deployment

Pushing to `main` triggers `.github/workflows/deploy.yml` to build and publish `./dist` to GitHub Pages.

In the GitHub repository settings, ensure **Settings -> Pages -> Build and deployment -> Source** is set to **GitHub Actions**.
