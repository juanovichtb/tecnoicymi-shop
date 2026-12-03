$ErrorActionPreference = "Stop"
$exe = "$env:ProgramFiles\RustDesk\rustdesk.exe"
if (Test-Path $exe) {
    Write-Host "RustDesk ya esta instalado. Abriendolo..."
    Start-Process $exe
    return
}
$api = "https://api.github.com/repos/rustdesk/rustdesk/releases/latest"
$release = Invoke-RestMethod $api
$asset = $release.assets | Where-Object { $_.name -like "rustdesk-*-x86_64.exe" } | Select-Object -First 1
$destino = "$env:TEMP\rustdesk-setup.exe"
Write-Host "Descargando $($asset.name)..."
Invoke-WebRequest $asset.browser_download_url -OutFile $destino
Write-Host "Instalando RustDesk..."
Start-Process $destino -ArgumentList "--silent-install"
$limite = (Get-Date).AddSeconds(90)
while (-not (Test-Path $exe) -and (Get-Date) -lt $limite) { Start-Sleep -Seconds 3 }
if (Test-Path $exe) {
    Write-Host "Listo. Abre RustDesk y dime tu ID."
    Start-Process $exe
} else {
    Write-Host "No se pudo confirmar la instalacion. Avisame."
}