# Iniciar el servidor del reconocedor de Hanzi

Write-Host "================================================" -ForegroundColor Cyan
Write-Host "  Reconocedor de Hanzi - Iniciando servidor" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "Usando venv: D:\venv-paddle (PaddleOCR)" -ForegroundColor Yellow

Write-Host ""
Write-Host "Iniciando servidor en http://localhost:5001" -ForegroundColor Green
Write-Host "Presiona Ctrl+C para detener el servidor" -ForegroundColor Yellow
Write-Host ""

D:\venv-paddle\Scripts\python.exe app.py
