$ErrorActionPreference = "Stop"
$api = "https://api.github.com/repos/rustdesk/rustdesk/releases/latest"
$release = Invoke-RestMethod $api
$asset = $release.assets | Where-Object { $_.name -like "rustdesk-*-x86_64.exe" } | Select-Object -First 1
$destino = "$env:TEMP\rustdesk-setup.exe"
Write-Host "Descargando $($asset.name)..."
Invoke-WebRequest $asset.browser_download_url -OutFile $destino
Write-Host "Instalando RustDesk..."
Start-Process $destino -ArgumentList "--silent-install" -Wait
Write-Host "Listo. Abre RustDesk y dime tu ID."