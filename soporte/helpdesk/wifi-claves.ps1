# TECNOICYMI - Redes Wi-Fi guardadas y sus contrasenas (con interfaz)
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()

$acento = [System.Drawing.ColorTranslator]::FromHtml("#c97935")
$texto  = [System.Drawing.ColorTranslator]::FromHtml("#222222")
$script:redes = @()

$esAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)

# Lee los perfiles Wi-Fi exportandolos a XML temporal (no depende del idioma de Windows)
function Get-RedesWifi {
    $tmp = Join-Path $env:TEMP ("wifi_" + [guid]::NewGuid().ToString("N"))
    New-Item -ItemType Directory -Path $tmp -Force | Out-Null
    try {
        & netsh wlan export profile key=clear folder="$tmp" | Out-Null
        foreach ($f in Get-ChildItem -Path $tmp -Filter *.xml -ErrorAction SilentlyContinue) {
            try {
                [xml]$x = Get-Content -LiteralPath $f.FullName -Raw -Encoding UTF8
                $p = $x.WLANProfile
                $sec = $p.MSM.security
                $auth = "$($sec.authEncryption.authentication)"
                $clave = "$($sec.sharedKey.keyMaterial)"
                if ($auth -match "open" -and -not $clave) { $clave = ""; $nota = "Red abierta (sin clave)" }
                elseif ($auth -match "WPA.?Enterprise|WPA2.?Enterprise|WPA3.?Enterprise" -or $sec.OneX) { $clave = ""; $nota = "Red de empresa (usuario y clave propios)" }
                elseif (-not $clave) { $nota = "No disponible" }
                else { $nota = "" }
                [pscustomobject]@{
                    Red       = "$($p.name)"
                    Seguridad = $auth
                    Clave     = $clave
                    Nota      = $nota
                }
            } catch { }
        }
    }
    finally {
        # Se borran los XML temporales: contienen contrasenas en texto
        Remove-Item -LiteralPath $tmp -Recurse -Force -ErrorAction SilentlyContinue
    }
}

# Ventana
$form = New-Object System.Windows.Forms.Form
$form.Text = "TECNOICYMI - Redes Wi-Fi guardadas"
$form.Size = New-Object System.Drawing.Size(820, 480)
$form.MinimumSize = New-Object System.Drawing.Size(640, 400)
$form.StartPosition = "CenterScreen"
$form.BackColor = [System.Drawing.ColorTranslator]::FromHtml("#f7f7f7")
$form.Font = New-Object System.Drawing.Font("Segoe UI", 9)

$titulo = New-Object System.Windows.Forms.Label
$titulo.Text = "Redes Wi-Fi guardadas en este equipo"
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

$chk = New-Object System.Windows.Forms.CheckBox
$chk.Text = "Mostrar contrasenas"
$chk.Location = New-Object System.Drawing.Point(18, 66)
$chk.AutoSize = $true
$form.Controls.Add($chk)

$grid = New-Object System.Windows.Forms.DataGridView
$grid.Location = New-Object System.Drawing.Point(16, 94)
$grid.Size = New-Object System.Drawing.Size(772, 280)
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
foreach ($c in @(@("Red","Red",200), @("Seguridad","Seguridad",110), @("Clave","Contrasena",200), @("Nota","Nota",180))) {
    $i = $grid.Columns.Add($c[0], $c[1])
    $grid.Columns[$i].FillWeight = $c[2]
    $grid.Columns[$i].SortMode = "NotSortable"
}
$form.Controls.Add($grid)

function Nuevo-Boton($txt, $x, $principal) {
    $b = New-Object System.Windows.Forms.Button
    $b.Text = $txt
    $b.Size = New-Object System.Drawing.Size(170, 36)
    $b.Location = New-Object System.Drawing.Point($x, 390)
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
$btnCopiar     = Nuevo-Boton "Copiar contrasena" 196 $true
$btnCerrar     = Nuevo-Boton "Cerrar" 376 $false
$form.Controls.AddRange(@($btnActualizar, $btnCopiar, $btnCerrar))

function Pintar {
    $grid.Rows.Clear()
    foreach ($r in $script:redes) {
        if ($r.Clave) { $vista = if ($chk.Checked) { $r.Clave } else { "********" } } else { $vista = "-" }
        $idx = $grid.Rows.Add($r.Red, $r.Seguridad, $vista, $r.Nota)
        $grid.Rows[$idx].Tag = $r.Clave
    }
    $grid.ClearSelection()
}

function Cargar {
    $grid.Rows.Clear()
    if (-not $esAdmin) {
        $lblEstado.ForeColor = [System.Drawing.Color]::Firebrick
        $lblEstado.Text = "Falta permiso: cierra esta ventana y abre PowerShell como administrador."
        return
    }
    try {
        $script:redes = @(Get-RedesWifi | Sort-Object Red)
    } catch {
        $lblEstado.ForeColor = [System.Drawing.Color]::Firebrick
        $lblEstado.Text = "No se pudo leer las redes: $($_.Exception.Message)"
        return
    }
    if ($script:redes.Count -eq 0) {
        $lblEstado.ForeColor = [System.Drawing.Color]::DarkOrange
        $lblEstado.Text = "No hay redes Wi-Fi guardadas (o este equipo no tiene tarjeta Wi-Fi)."
    } else {
        $lblEstado.ForeColor = [System.Drawing.ColorTranslator]::FromHtml("#647a4b")
        $lblEstado.Text = "$($script:redes.Count) red(es) guardada(s). Selecciona una y pulsa Copiar contrasena."
    }
    Pintar
}

$chk.Add_CheckedChanged({ Pintar })
$btnActualizar.Add_Click({ Cargar })
$btnCerrar.Add_Click({ $form.Close() })
$btnCopiar.Add_Click({
    if ($grid.SelectedRows.Count -eq 0) {
        $lblEstado.ForeColor = [System.Drawing.Color]::DarkOrange
        $lblEstado.Text = "Primero selecciona una red de la lista."
        return
    }
    $clave = "$($grid.SelectedRows[0].Tag)"
    if (-not $clave) {
        $lblEstado.ForeColor = [System.Drawing.Color]::DarkOrange
        $lblEstado.Text = "Esa red no tiene contrasena disponible."
        return
    }
    [System.Windows.Forms.Clipboard]::SetText($clave)
    $lblEstado.ForeColor = [System.Drawing.ColorTranslator]::FromHtml("#647a4b")
    $lblEstado.Text = "Contrasena copiada al portapapeles."
})

$form.Add_Shown({ Cargar })
[void]$form.ShowDialog()