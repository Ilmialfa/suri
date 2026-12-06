$ErrorActionPreference = "Stop"

Write-Host "== Memeriksa tipe TypeScript ==" -ForegroundColor Cyan
npm run typecheck
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "== Menjalankan seluruh pengujian ==" -ForegroundColor Cyan
npm test
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "== Membangun CLI & bundel web Vite ==" -ForegroundColor Cyan
npm run build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "Selesai! Siap dipublikasikan ke GitHub & Vercel." -ForegroundColor Green
