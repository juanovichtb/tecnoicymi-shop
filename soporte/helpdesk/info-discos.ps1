# TECNOICYMI - Informacion de discos (con interfaz)
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()

$script:datos = @()
$acento = [System.Drawing.ColorTranslator]::FromHtml("#c97935")
$texto  = [System.Drawing.ColorTranslator]::FromHtml("#222222")

function Get-DatosDiscos {
    Get-PhysicalDisk -ErrorAction Stop |
        Sort-Object { [int]$_.DeviceId } |
        ForEach-Object {
            [pscustomobject]@{
                ID           = $_.DeviceId
                Nombre       = $_.FriendlyName
                Serie        = ("$($_.SerialNumber)").Trim()
                Tipo         = $_.MediaType
                Bus          = $_.BusType
                CapacidadGiB = [math]::Round($_.Size / 1GB, 2)
                Salud        = $_.HealthStatus
                Estado       = ($_.OperationalStatus -join ", ")
            }
        }
}

# Ventana
$form = New-Object System.Windows.Forms.Form
$form.Text = "TECNOICYMI - Informacion de discos"
$form.Size = New-Object System.Drawing.Size(900, 460)
$form.MinimumSize = New-Object System.Drawing.Size(700, 380)
$form.StartPosition = "CenterScreen"
$form.BackColor = [System.Drawing.ColorTranslator]::FromHtml("#f7f7f7")
$form.Font = New-Object System.Drawing.Font("Segoe UI", 9)

$titulo = New-Object System.Windows.Forms.Label
$titulo.Text = "Discos de este equipo"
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

# Tabla
$grid = New-Object System.Windows.Forms.DataGridView
$grid.Location = New-Object System.Drawing.Point(16, 70)
$grid.Size = New-Object System.Drawing.Size(852, 270)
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
    @("ID","ID",40), @("Nombre","Nombre",170), @("Serie","Serie",150),
    @("Tipo","Tipo",70), @("Bus","Bus",60), @("Capacidad","Capacidad (GiB)",90),
    @("Salud","Salud",80), @("Estado","Estado",90))) {
    $i = $grid.Columns.Add($c[0], $c[1])
    $grid.Columns[$i].FillWeight = $c[2]
}
$form.Controls.Add($grid)

# Botones
function Nuevo-Boton($texto, $x, $principal) {
    $b = New-Object System.Windows.Forms.Button
    $b.Text = $texto
    $b.Size = New-Object System.Drawing.Size(150, 36)
    $b.Location = New-Object System.Drawing.Point($x, 356)
    $b.Anchor = "Bottom,Left"
    $b.FlatStyle = "Flat"
    $b.FlatAppearance.BorderColor = $script:texto
    $b.FlatAppearance.BorderSize = 2
    $b.Font = New-Object System.Drawing.Font("Segoe UI", 9, [System.Drawing.FontStyle]::Bold)
    if ($principal) { $b.BackColor = $script:acento; $b.ForeColor = [System.Drawing.Color]::White }
    else { $b.BackColor = [System.Drawing.Color]::White; $b.ForeColor = $script:texto }
    $b.Cursor = "Hand"
    return $b
}

$btnActualizar = Nuevo-Boton "Actualizar" 16 $true
$btnCopiar     = Nuevo-Boton "Copiar informacion" 176 $false
$btnCerrar     = Nuevo-Boton "Cerrar" 336 $false
$form.Controls.AddRange(@($btnActualizar, $btnCopiar, $btnCerrar))

# Cargar datos
function Cargar {
    $grid.Rows.Clear()
    try {
        $script:datos = @(Get-DatosDiscos)
    }
    catch {
        $lblEstado.ForeColor = [System.Drawing.Color]::Firebrick
        $lblEstado.Text = "No se pudo leer la informacion de los discos: $($_.Exception.Message)"
        return
    }

    foreach ($d in $script:datos) {
        $idx = $grid.Rows.Add($d.ID, $d.Nombre, $d.Serie, $d.Tipo, $d.Bus, $d.CapacidadGiB, $d.Salud, $d.Estado)
        $celda = $grid.Rows[$idx].Cells["Salud"]
        if ("$($d.Salud)" -eq "Healthy") {
            $celda.Style.BackColor = [System.Drawing.ColorTranslator]::FromHtml("#e3efd8")
            $celda.Style.ForeColor = [System.Drawing.ColorTranslator]::FromHtml("#3d5a1f")
        } else {
            $celda.Style.BackColor = [System.Drawing.ColorTranslator]::FromHtml("#fff3cd")
            $celda.Style.ForeColor = [System.Drawing.ColorTranslator]::FromHtml("#7a5a00")
        }
    }
    $grid.ClearSelection()

    $total = $script:datos.Count
    $sanos = @($script:datos | Where-Object { "$($_.Salud)" -eq "Healthy" }).Count
    if ($total -eq 0) {
        $lblEstado.ForeColor = [System.Drawing.Color]::Firebrick
        $lblEstado.Text = "No se encontraron discos."
    } elseif ($sanos -eq $total) {
        $lblEstado.ForeColor = [System.Drawing.ColorTranslator]::FromHtml("#647a4b")
        $lblEstado.Text = "$total disco(s) detectado(s). Todos reportan estado Healthy."
    } else {
        $lblEstado.ForeColor = [System.Drawing.Color]::DarkOrange
        $lblEstado.Text = "$total disco(s) detectado(s). $($total - $sanos) con un estado distinto de Healthy."
    }
}

$btnActualizar.Add_Click({ Cargar })
$btnCerrar.Add_Click({ $form.Close() })
$btnCopiar.Add_Click({
    if ($script:datos.Count -eq 0) { return }
    $info = ($script:datos | Format-List | Out-String).Trim()
    [System.Windows.Forms.Clipboard]::SetText($info)
    $lblEstado.ForeColor = [System.Drawing.ColorTranslator]::FromHtml("#647a4b")
    $lblEstado.Text = "Informacion copiada al portapapeles."
})

$form.Add_Shown({ Cargar })
[void]$form.ShowDialog()