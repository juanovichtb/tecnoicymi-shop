$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$admin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $admin) {
    Write-Host "Cierra esta ventana, abre PowerShell como Administrador (clic derecho, Ejecutar como administrador) y pega el comando de nuevo." -ForegroundColor Yellow
    return
}

$exe = "$env:ProgramFiles\RustDesk\rustdesk.exe"

try {
    if (Test-Path $exe) {
        Write-Host "RustDesk ya esta instalado. Abriendolo..." -ForegroundColor Green
        Start-Process $exe
        return
    }

    Write-Host "Buscando la ultima version..."
    $release = Invoke-RestMethod "https://api.github.com/repos/rustdesk/rustdesk/releases/latest" -Headers @{ "User-Agent" = "tecnoicymi" }
    $asset = $release.assets | Where-Object { $_.name -like "rustdesk-*-x86_64.exe" } | Select-Object -First 1
    if (-not $asset) { throw "No se encontro el instalador para Windows." }

    $destino = "$env:TEMP\rustdesk-setup.exe"
    Write-Host "Descargando $($asset.name)..."
    Invoke-WebRequest $asset.browser_download_url -OutFile $destino -UseBasicParsing

    if ($asset.digest -like "sha256:*") {
        $esperado = $asset.digest.Substring(7).ToLower()
        $real = (Get-FileHash $destino -Algorithm SHA256).Hash.ToLower()
        if ($esperado -ne $real) {
            Remove-Item $destino -Force
            throw "El archivo descargado no coincide con el oficial. Instalacion cancelada."
        }
        Write-Host "Archivo verificado." -ForegroundColor Green
    }

    Write-Host "Instalando RustDesk, espera un momento..."
    Start-Process $destino -ArgumentList "--silent-install"

    $limite = (Get-Date).AddSeconds(90)
    while (-not (Test-Path $exe) -and (Get-Date) -lt $limite) { Start-Sleep -Seconds 3 }

    if (Test-Path $exe) {
        Start-Sleep -Seconds 5
        Start-Process $exe
        Write-Host "Listo. RustDesk se esta abriendo." -ForegroundColor Green
        try {
            $id = (& $exe --get-id) | Out-String
            if ($id.Trim()) { Write-Host "Tu ID es: $($id.Trim())" -ForegroundColor Cyan }
        } catch {}
        Write-Host "Dime tu ID para conectarme."
    } else {
        Write-Host "No se pudo confirmar la instalacion. Avisame." -ForegroundColor Red
    }
}
catch {
    Write-Host "Ocurrio un problema: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "Avisame y lo revisamos."
}