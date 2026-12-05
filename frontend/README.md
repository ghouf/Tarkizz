# Tarkizz frontend

The Next.js teacher workspace opens on **My classes**. Open a class card and choose a module to add lectures with a course PDF, PPTX slides, TD worksheet, or TP lab. The class page also shows its meeting and roster. The QCM action requests generation from the backend using the saved course PDF or presentation.

## Run locally

From the Tarkizz repository root in PowerShell:

```powershell
cd frontend
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
npm.cmd install
npm.cmd run dev
```

Open http://localhost:3000. The environment file is optional in demo mode. With the example configuration, Tarkizz uses fictional class, module, teacher, and student data and saves demo lectures and their files in the current browser. Connect the backend to store lectures on the server and generate QCMs.

```powershell
npm.cmd run typecheck
npm.cmd run build
npm.cmd start
```

Run `npm.cmd start` after building to serve the production build. Stop the dev server first if both would use port 3000.

See [runtime requirements](REQUIREMENTS.md) and the [backend API contract](docs/api.md).
