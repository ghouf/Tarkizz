# Tarkizz frontend

The Next.js teacher workspace opens on **My classes**. Open a class card and choose a module to add lectures with a course PDF, PPTX slides, TD worksheet, or TP lab. In the local workspace, **Generate QCM** uses the course PDF and readable presentation text, then opens the published quiz. Reopen it with **View QCM** on the lecture or under **Published QCMs** on the Dashboard.

## Run locally

From the Tarkizz repository root in PowerShell:

```powershell
cd frontend
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
npm.cmd ci
npm.cmd run dev
```

Open http://localhost:3000. With the example configuration, Tarkizz uses fictional class, module, teacher, and student data and saves lectures and their files in the current browser. To generate a QCM, configure `OPENAI_API_KEY` for the Python backend and run `python -m backend.runtime` from the repository root. The frontend uses port 8000 by default. [Backend setup](../backend/runtime/README.md)

```powershell
npm.cmd run typecheck
npm.cmd run build
npm.cmd start
```

Run `npm.cmd start` after building to serve the production build. Stop the dev server first if both would use port 3000.

See [runtime requirements](REQUIREMENTS.md) and the [backend API contract](docs/api.md).
