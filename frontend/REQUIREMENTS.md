# Frontend requirements

- Node.js 20.9 or newer and npm. Run `npm ci` to install the exact versions listed in `package-lock.json`.
- A modern browser with native popover support.
- Demo mode runs locally with fictional data. `TARKIZZ_API_BASE_URL` optionally connects a workspace backend. `TARKIZZ_QCM_API_BASE_URL` overrides the session QCM service URL, which defaults to `http://127.0.0.1:8000`. See `.env.example`.
