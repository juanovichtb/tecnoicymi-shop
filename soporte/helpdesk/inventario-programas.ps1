# TECNOICYMI - Inventario de programas instalados (con interfaz)
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()

$acento = [System.Drawing.ColorTranslator]::FromHtml("#c97935")
$texto  = [System.Drawing.ColorTranslator]::FromHtml("#222222")
$verde  = [System.Drawing.ColorTranslator]::FromHtml("#647a4b")
$script:programas = @()
$script:visibles  = @()

# Lee el registro con la API de .NET (64 bits, 32 bits y usuario actual).
# No usa Win32_Product ni Get-ItemProperty.
function Get-Programas {
    $origenes = @(
        @([Microsoft.Win32.RegistryHive]::LocalMachine, [Microsoft.Win32.RegistryView]::Registry64),
        @([Microsoft.Win32.RegistryHive]::LocalMachine, [Microsoft.Win32.RegistryView]::Registry32),
        @([Microsoft.Win32.RegistryHive]::CurrentUser,  [Microsoft.Win32.RegistryView]::Registry64)
    )
    $subruta = 'SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall'
    $lista   = New-Object System.Collections.ArrayList
    $vistos  = @{}
    $cultura = [System.Globalization.CultureInfo]::InvariantCulture
    $estilo  = [System.Globalization.NumberStyles]::Float

    foreach ($o in $origenes) {
        $base = $null
        $raiz = $null
        try {
            $base = [Microsoft.Win32.RegistryKey]::OpenBaseKey($o[0], $o[1])
            $raiz = $base.OpenSubKey($subruta)
            if ($null -eq $raiz) { continue }

            foreach ($nombreClave in $raiz.GetSubKeyNames()) {
                $k = $null
                try {
                    $k = $raiz.OpenSubKey($nombreClave)
                    if ($null -eq $k) { continue }

                    $nombre = "$($k.GetValue('DisplayName'))".Trim()
                    if (-not $nombre) { continue }
                    if ("$($k.GetValue('SystemComponent'))" -eq "1") { continue }

                    $ver   = "$($k.GetValue('DisplayVersion'))"
                    $clave = "$nombre|$ver"
                    if ($vistos.ContainsKey($clave)) { continue }
                    $vistos[$clave] = $true

                    $f = "$($k.GetValue('InstallDate'))"
                    if ($f -match '^\d{8}$') {
                        $f = "{0}-{1}-{2}" -f $f.Substring(0,4), $f.Substring(4,2), $f.Substring(6,2)
                    }

                    $mb = $null
                    $n = 0.0
                    if ([double]::TryParse("$($k.GetValue('EstimatedSize'))", $estilo, $cultura, [ref]$n) -and $n -gt 0) {
                        $mb = [math]::Round($n / 1024, 1)
                    }

                    [void]$lista.Add([pscustomobject]@{
                        Nombre           = $nombre
                        Version          = $ver
                        Editor           = "$($k.GetValue('Publisher'))"
                        FechaInstalacion = $f
                        TamanoMB         = $mb
                    })
                } catch { }
                finally { if ($k) { $k.Close() } }
            }
        } catch { }
        finally {
            if ($raiz) { $raiz.Close() }
            if ($base) { $base.Close() }
        }
    }
    return @($lista | Sort-Object Nombre)
}

# Ventana
$form = New-Object System.Windows.Forms.Form
$form.Text = "TECNOICYMI - Inventario de programas"
$form.Size = New-Object System.Drawing.Size(960, 560)
$form.MinimumSize = New-Object System.Drawing.Size(760, 440)
$form.StartPosition = "CenterScreen"
$form.BackColor = [System.Drawing.ColorTranslator]::FromHtml("#f7f7f7")
$form.Font = New-Object System.Drawing.Font("Segoe UI", 9)

$titulo = New-Object System.Windows.Forms.Label
$titulo.Text = "Programas instalados en este equipo"
$titulo.Font = New-Object System.Drawing.Font("Segoe UI", 13, [System.Drawing.FontStyle]::Bold)
$titulo.ForeColor = $texto
$titulo.Location = New-Object System.Drawing.Point(16, 12)
$titulo.AutoSize = $true
$form.Controls.Add($titulo)

$lblEstado = New-Object System.Windows.Forms.Label
$lblEstado.Text = "Cargando..."
$lblEstado.ForeColor = [System.Drawing.ColorTranslator]::FromHtml("#535353")
$lblEstado.Location = New-Object System.Drawing.Point(18, 42)
$lblEstado.AutoSize = $true
$form.Controls.Add($lblEstado)

$lblBuscar = New-Object System.Windows.Forms.Label
$lblBuscar.Text = "Buscar:"
$lblBuscar.Location = New-Object System.Drawing.Point(18, 72)
$lblBuscar.AutoSize = $true
$form.Controls.Add($lblBuscar)

$txtBuscar = New-Object System.Windows.Forms.TextBox
$txtBuscar.Location = New-Object System.Drawing.Point(70, 69)
$txtBuscar.Size = New-Object System.Drawing.Size(300, 24)
$form.Controls.Add($txtBuscar)

# Tabla
$grid = New-Object System.Windows.Forms.DataGridView
$grid.Location = New-Object System.Drawing.Point(16, 102)
$grid.Size = New-Object System.Drawing.Size(912, 348)
$grid.Anchor = "Top,Bottom,Left,Right"
$grid.ReadOnly = $true
$grid.AllowUserToAddRows = $false
$grid.AllowUserToDeleteRows = $false
$grid.RowHeadersVisible = $false
$grid.SelectionMode = "FullRowSelect"
$grid.MultiSelect = $false
$grid.BackgroundColor = [System.Drawing.Color]::White
$grid.BorderStyle = "FixedSingle"
$grid.AutoSizeColumnsMode = "Fill"
$grid.EnableHeadersVisualStyles = $false
$grid.ColumnHeadersDefaultCellStyle.BackColor = $texto
$grid.ColumnHeadersDefaultCellStyle.ForeColor = [System.Drawing.Color]::White
$grid.ColumnHeadersDefaultCellStyle.Font = New-Object System.Drawing.Font("Segoe UI", 9, [System.Drawing.FontStyle]::Bold)
foreach ($c in @(
    @("Nombre","Nombre",300), @("Version","Version",110), @("Editor","Editor",200),
    @("Fecha","Fecha de instalacion",120), @("Tamano","Tamano (MB)",90))) {
    $i = $grid.Columns.Add($c[0], $c[1])
    $grid.Columns[$i].FillWeight = $c[2]
}
$grid.Columns["Tamano"].SortMode = "NotSortable"
$form.Controls.Add($grid)

# Botones
function Nuevo-Boton($txt, $x, $principal) {
    $b = New-Object System.Windows.Forms.Button
    $b.Text = $txt
    $b.Size = New-Object System.Drawing.Size(150, 36)
    $b.Location = New-Object System.Drawing.Point($x, 468)
    $b.Anchor = "Bottom,Left"
    $b.FlatStyle = "Flat"
    $b.FlatAppearance.BorderColor = $texto
    $b.FlatAppearance.BorderSize = 2
    $b.Font = New-Object System.Drawing.Font("Segoe UI", 9, [System.Drawing.FontStyle]::Bold)
    if ($principal) { $b.BackColor = $acento; $b.ForeColor = [System.Drawing.Color]::White }
    else { $b.BackColor = [System.Drawing.Color]::White; $b.ForeColor = $texto }
    $b.Cursor = "Hand"
    return $b
}
$btnActualizar = Nuevo-Boton "Actualizar" 16 $false
$btnCsv        = Nuevo-Boton "Exportar CSV" 176 $true
$btnTxt        = Nuevo-Boton "Exportar TXT" 336 $true
$btnCerrar     = Nuevo-Boton "Cerrar" 496 $false
$form.Controls.AddRange(@($btnActualizar, $btnCsv, $btnTxt, $btnCerrar))

# Muestra la lista (con filtro de busqueda)
function Pintar {
    $grid.Rows.Clear()
    $q = $txtBuscar.Text.Trim()
    if ($q) {
        $script:visibles = @($script:programas | Where-Object {
            (($_.Nombre + " " + $_.Version + " " + $_.Editor).IndexOf($q, [System.StringComparison]::OrdinalIgnoreCase) -ge 0)
        })
    } else {
        $script:visibles = @($script:programas)
    }
    foreach ($p in $script:visibles) {
        $tam = ""
        if ($null -ne $p.TamanoMB) { $tam = "$($p.TamanoMB)" }
        [void]$grid.Rows.Add($p.Nombre, $p.Version, $p.Editor, $p.FechaInstalacion, $tam)
    }
    $grid.ClearSelection()
    $lblEstado.ForeColor = $verde
    $lblEstado.Text = "Mostrando $($script:visibles.Count) de $($script:programas.Count) programas. Los archivos exportados incluyen lo que ves en la tabla."
}

function Cargar {
    $grid.Rows.Clear()
    $lblEstado.ForeColor = [System.Drawing.ColorTranslator]::FromHtml("#535353")
    $lblEstado.Text = "Leyendo programas instalados..."
    $form.Refresh()
    try {
        $script:programas = @(Get-Programas)
    } catch {
        $lblEstado.ForeColor = [System.Drawing.Color]::Firebrick
        $lblEstado.Text = "No se pudo leer la lista: $($_.Exception.Message) (linea $($_.InvocationInfo.ScriptLineNumber))"
        return
    }
    Pintar
}

# Exportar a CSV o TXT en el Escritorio
function Exportar($tipo) {
    if ($script:visibles.Count -eq 0) {
        $lblEstado.ForeColor = [System.Drawing.Color]::DarkOrange
        $lblEstado.Text = "No hay programas para exportar."
        return
    }
    try {
        $escritorio = [Environment]::GetFolderPath("Desktop")
        $base = "inventario-{0}-{1}" -f $env:COMPUTERNAME, (Get-Date -Format "yyyy-MM-dd")
        $ruta = Join-Path $escritorio ("$base.$tipo")

        if ($tipo -eq "csv") {
            $script:visibles | Export-Csv -Path $ruta -NoTypeInformation -Encoding UTF8
        } else {
            $cabecera = @(
                "INVENTARIO DE PROGRAMAS - TECNOICYMI",
                "Equipo: $env:COMPUTERNAME",
                "Usuario: $env:USERNAME",
                "Fecha: $(Get-Date -Format 'yyyy-MM-dd HH:mm')",
                "Total: $($script:visibles.Count) programas",
                ""
            )
            $tabla = $script:visibles | Format-Table -AutoSize | Out-String -Width 4096
            Set-Content -Path $ruta -Value ($cabecera + $tabla) -Encoding UTF8
        }

        $lblEstado.ForeColor = $verde
        $lblEstado.Text = "Archivo guardado en el Escritorio: $base.$tipo"
        Start-Process explorer.exe -ArgumentList "/select,`"$ruta`""
    } catch {
        $lblEstado.ForeColor = [System.Drawing.Color]::Firebrick
        $lblEstado.Text = "No se pudo guardar el archivo: $($_.Exception.Message)"
    }
}

$txtBuscar.Add_TextChanged({ Pintar })
$btnActualizar.Add_Click({ Cargar })
$btnCsv.Add_Click({ Exportar "csv" })
$btnTxt.Add_Click({ Exportar "txt" })
$btnCerrar.Add_Click({ $form.Close() })

$form.Add_Shown({ Cargar })
[void]$form.ShowDialog()