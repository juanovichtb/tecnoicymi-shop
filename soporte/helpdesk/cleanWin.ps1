Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()

$esAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $esAdmin) {
    [System.Windows.Forms.MessageBox]::Show("Cierra esta ventana, abre PowerShell como Administrador (clic derecho, Ejecutar como administrador) y vuelve a pegar el comando.","Limpieza Facil","OK","Warning") | Out-Null
    return
}

$items = @(
    @{ N="Temporales del usuario";  R=$env:TEMP;                 D="Archivos que los programas crean y olvidan. Seguro borrarlos." },
    @{ N="Temporales de Windows";   R="$env:SystemRoot\Temp";     D="Lo mismo, creado por el sistema. Seguro borrarlo." },
    @{ N="Prefetch";                R="$env:SystemRoot\Prefetch"; D="Acelera la apertura de programas. Windows lo recrea; el proximo arranque puede tardar un poco mas." }
)

function Tam($r) {
    $s = (Get-ChildItem $r -Recurse -Force -ErrorAction SilentlyContinue |
          Where-Object { -not $_.PSIsContainer } | Measure-Object Length -Sum).Sum
    if ($s) { [int64]$s } else { 0 }
}
function MB($b) { [math]::Round($b / 1MB, 1) }

$form = New-Object System.Windows.Forms.Form
$form.Text = "Limpieza Facil - tecnoicymi"
$form.Size = New-Object System.Drawing.Size(560,560)
$form.StartPosition = "CenterScreen"
$form.FormBorderStyle = "FixedDialog"
$form.MaximizeBox = $false
$form.Font = New-Object System.Drawing.Font("Segoe UI",10)

$titulo = New-Object System.Windows.Forms.Label
$titulo.Text = "Libera espacio en tu laptop"
$titulo.Font = New-Object System.Drawing.Font("Segoe UI",16,[System.Drawing.FontStyle]::Bold)
$titulo.Location = "20,15"; $titulo.Size = "500,35"
$form.Controls.Add($titulo)

$sub = New-Object System.Windows.Forms.Label
$sub.Text = "Elige que limpiar. No se borran documentos, fotos ni programas."
$sub.Location = "20,52"; $sub.Size = "510,25"; $sub.ForeColor = "Gray"
$form.Controls.Add($sub)

$y = 90
foreach ($it in $items) {
    $cb = New-Object System.Windows.Forms.CheckBox
    $cb.Text = "$($it.N)  -  (sin analizar)"
    $cb.Checked = $true
    $cb.Location = "20,$y"; $cb.Size = "510,25"
    $cb.Font = New-Object System.Drawing.Font("Segoe UI",10,[System.Drawing.FontStyle]::Bold)
    $form.Controls.Add($cb)

    $d = New-Object System.Windows.Forms.Label
    $d.Text = $it.D
    $d.Location = "40,$($y+25)"; $d.Size = "490,40"; $d.ForeColor = "DimGray"
    $form.Controls.Add($d)

    $it.CB = $cb
    $y += 75
}

$btnAn = New-Object System.Windows.Forms.Button
$btnAn.Text = "1. Analizar"
$btnAn.Location = "20,$y"; $btnAn.Size = "160,40"
$form.Controls.Add($btnAn)

$btnLim = New-Object System.Windows.Forms.Button
$btnLim.Text = "2. Limpiar"
$btnLim.Location = "200,$y"; $btnLim.Size = "160,40"
$btnLim.BackColor = "SeaGreen"; $btnLim.ForeColor = "White"
$btnLim.FlatStyle = "Flat"
$form.Controls.Add($btnLim)

$btnSal = New-Object System.Windows.Forms.Button
$btnSal.Text = "Salir"
$btnSal.Location = "380,$y"; $btnSal.Size = "150,40"
$form.Controls.Add($btnSal)

$y += 55
$barra = New-Object System.Windows.Forms.ProgressBar
$barra.Location = "20,$y"; $barra.Size = "510,22"
$form.Controls.Add($barra)

$y += 32
$log = New-Object System.Windows.Forms.TextBox
$log.Multiline = $true; $log.ReadOnly = $true; $log.ScrollBars = "Vertical"
$log.Location = "20,$y"; $log.Size = "510,100"
$form.Controls.Add($log)

function Escribir($t) { $log.AppendText("$t`r`n"); [System.Windows.Forms.Application]::DoEvents() }

$btnAn.Add_Click({
    $form.Cursor = "WaitCursor"
    $total = 0
    foreach ($it in $items) {
        $it.T = Tam $it.R
        $total += $it.T
        $it.CB.Text = "$($it.N)  -  $(MB $it.T) MB"
        [System.Windows.Forms.Application]::DoEvents()
    }
    Escribir "Analisis listo. Total posible: $(MB $total) MB"
    $form.Cursor = "Default"
})

$btnLim.Add_Click({
    $sel = $items | Where-Object { $_.CB.Checked }
    if (-not $sel) {
        [System.Windows.Forms.MessageBox]::Show("Marca al menos una opcion.","Limpieza Facil") | Out-Null
        return
    }
    $r = [System.Windows.Forms.MessageBox]::Show("Se borraran los archivos temporales seleccionados. Desea continuar?","Confirmar","YesNo","Question")
    if ($r -ne "Yes") { return }

    $form.Cursor = "WaitCursor"
    $btnLim.Enabled = $false; $btnAn.Enabled = $false
    $barra.Value = 0
    $liberado = 0; $n = 0
    foreach ($it in $sel) {
        $n++
        Escribir "Limpiando: $($it.N)..."
        $antes = Tam $it.R
        Get-ChildItem $it.R -Force -ErrorAction SilentlyContinue | ForEach-Object {
            Remove-Item $_.FullName -Recurse -Force -ErrorAction SilentlyContinue
            [System.Windows.Forms.Application]::DoEvents()
        }
        $dif = $antes - (Tam $it.R)
        $liberado += $dif
        $it.CB.Text = "$($it.N)  -  limpio"
        Escribir "  OK: $(MB $dif) MB liberados"
        $barra.Value = [int](($n / $sel.Count) * 100)
    }
    Escribir "Listo! Total liberado: $(MB $liberado) MB"
    Escribir "Los archivos en uso se omiten; es normal."
    $form.Cursor = "Default"
    $btnLim.Enabled = $true; $btnAn.Enabled = $true
    [System.Windows.Forms.MessageBox]::Show("Espacio liberado: $(MB $liberado) MB`n`nConsejo: reinicia el equipo para liberar mas.","Listo!","OK","Information") | Out-Null
})

$btnSal.Add_Click({ $form.Close() })

$form.Add_Shown({ $btnAn.PerformClick() })
[void]$form.ShowDialog()