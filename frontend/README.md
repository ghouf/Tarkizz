# Tarkizz frontend

The Next.js teacher workspace opens on **My classes**. Use the sidebar to see the dashboard or browse students. Open a class card to see its recurring meeting and roster. The account button shows the current teacher’s profile.

## Run locally

From the Tarkizz repository root in PowerShell:

```powershell
cd frontend
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
npm.cmd install
npm.cmd run dev
```

Open http://localhost:3000. The environment file is optional in demo mode. With the example configuration the app uses fictional class, teacher, and student data.

```powershell
npm.cmd run typecheck
npm.cmd run build
npm.cmd start
```

Run `npm.cmd start` after building to serve the production build. Stop the dev server first if both would use port 3000.

See [runtime requirements](REQUIREMENTS.md) and the [backend API contract](docs/api.md).
