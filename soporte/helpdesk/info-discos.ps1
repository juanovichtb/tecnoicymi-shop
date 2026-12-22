# TECNOICYMI - Informacion de discos
# Muestra datos y estado de salud de los discos fisicos del equipo.

try {
    $discos = Get-PhysicalDisk -ErrorAction Stop
}
catch {
    Write-Host ""
    Write-Host "No se pudo leer la informacion de los discos." -ForegroundColor Red
    Write-Host "Detalle: $($_.Exception.Message)" -ForegroundColor DarkGray
    return
}

Write-Host ""
Write-Host "=== INFORMACION DE DISCOS ===" -ForegroundColor Cyan
Write-Host ""

$discos |
    Select-Object DeviceId,
        FriendlyName,
        SerialNumber,
        MediaType,
        BusType,
        @{Name="CapacidadGiB"; Expression={[math]::Round($_.Size / 1GB, 2)}},
        HealthStatus,
        OperationalStatus |
    Format-List

# Resumen de salud
Write-Host "=== RESUMEN ===" -ForegroundColor Cyan
foreach ($d in $discos) {
    $color = if ($d.HealthStatus -eq "Healthy") { "Green" } else { "Yellow" }
    Write-Host ("Disco {0} ({1}): {2}" -f $d.DeviceId, $d.FriendlyName, $d.HealthStatus) -ForegroundColor $color
}
Write-Host ""