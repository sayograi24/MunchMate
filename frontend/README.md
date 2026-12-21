# React + TypeScript + Vite

## Search metadata

Set `VITE_SITE_URL` to the public website origin before running the production build.
This adds canonical links and generates `robots.txt` and `sitemap.xml` using that origin.
Set `SEO_CATALOG_API_URL` to the public `/api/machines` endpoint during the build to include active machine pages in the sitemap and output their initial HTML. Rebuild after catalogue changes to refresh that snapshot.

Deploy the entire `dist` folder. Configure the host to serve existing files and route directories
first, then use `spa.html` for client-side routes. Keep `/api` and `/uploads` mapped to the backend
when using the default same-origin API setup. See `.env.example` for the build variables.

## Production setup

- Serve the site and API over HTTPS. Forward the public `Host` header when proxying
  the same-origin API. Set `APP_ORIGIN` in `backend/.env` to the public HTTPS origin.
  Configure `TRUST_PROXY` only for the trusted proxy addresses that can reach the
  API and verify that it overwrites the forwarded client IP headers.
- Apply `npm run migrate` in `backend` before updating the API. Generate distinct
  production secrets for `JWT_SECRET` and `ADMIN_MFA_KEY`. From a private server
  terminal, run `npm run admin:mfa -- admin@example.com` for each active admin
  and confirm the authenticator code. Production admin sign-in requires enrollment.
  To replace a lost authenticator, the server owner reruns enrollment after verifying
  identity. This invalidates that admin's existing sessions. Back up the MFA key
  securely alongside the backup procedure so enrollments survive a database restore.
- Set any approved public support details with `VITE_PUBLIC_CONTACT_EMAIL` and
  `VITE_PUBLIC_CONTACT_PHONE`. Keep SMTP credentials in the backend environment. The customer workflow is enquiry and quotation based; online checkout is disabled.
- Apply HSTS, `X-Content-Type-Options: nosniff`, and an appropriate Content Security
  Policy including `frame-ancestors 'none'` at the frontend host. Validate the policy against
  the actual site, API origin, and machine media before enforcing it.
- Take a consistent SQLite backup, including recently committed changes. Use the
  SQLite backup API or `.backup` rather than copying an active WAL database file.
  Restore into an isolated location and verify data integrity before relying on it.
- Use the administrator payment history only for historical records. Do not configure online payment credentials for this deployment.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```
