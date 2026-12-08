$ErrorActionPreference = 'Continue'
$dir = 'C:\GLM-game\public\assets\parts'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$log = 'C:\GLM-game\gen-assets.log'
Add-Type -AssemblyName System.Drawing

$style = ', cute sticker game icon, single object centered with wide white margins, thick dark outline, flat colors, solid pure white background, mobile game asset, no text'
$parts = @{
  'motherboard'        = 'computer motherboard green circuit board'
  'cpu'                = 'CPU processor chip'
  'ram'                = 'RAM memory stick module'
  'm-2-ssd'            = 'M.2 SSD solid state drive stick'
  'psu-cables'         = 'power supply unit box with cables'
  'router'             = 'wifi router box with two antennas'
  'rj-45-ethernet'     = 'ethernet cable connector plug'
  'wi-fi-setup'        = 'wifi signal waves symbol'
  'rack-rails'         = 'server rack metal mounting rails'
  'server-chassis'     = 'rack server chassis computer'
  'patch-to-switch'    = 'network patch cable lead'
  'win-admin-account'  = 'admin user icon person with shield'
  'shared-folder-smb'  = 'blue shared network folder'
  'shared-printer'     = 'office laser printer'
  'client-pc-connect'  = 'desktop computer with monitor'
  'save-print-test'    = 'document page coming out of printer'
  'domain-name'        = 'globe with website domain tag'
  'dns-a-record'       = 'dns signpost address plate'
  'web-server-nginx'   = 'web server tower rack equipment'
  'frontend-files'     = 'web browser window with ui panels'
  'database-mysql'     = 'database cylinder stack'
  'firewall-80-443'    = 'brick firewall shield with flame'
  'restart-service'    = 'circular refresh arrows symbol'
  'open-in-browser'    = 'web browser window with globe'
  'gaming-gpu'         = 'gaming graphics card gpu'
  'floppy-disk'        = 'floppy disk'
  'spare-cable'        = 'coiled cable bundle'
  'coffee-maker'       = 'coffee maker machine'
  'rgb-lights'         = 'rgb led light strip glowing'
  'old-modem'          = 'old dial-up modem device'
  'crypto-miner'       = 'crypto mining rig with coins'
  'usb-hub'            = 'usb hub with ports'
  'web-camera'         = 'webcam camera on stand'
}

function Save-Cropped($srcPath, $dstPath) {
  $src = [System.Drawing.Bitmap]::FromFile($srcPath)
  $cw = [int]($src.Width * 0.07); $ch = [int]($src.Height * 0.09)
  $rect = New-Object System.Drawing.Rectangle($cw, [int]($src.Height*0.04), ($src.Width - 2*$cw), ($src.Height - $ch - [int]($src.Height*0.04)))
  $out = New-Object System.Drawing.Bitmap(256, 256)
  $gfx = [System.Drawing.Graphics]::FromImage($out)
  $gfx.Clear([System.Drawing.Color]::White)
  $gfx.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $gfx.DrawImage($src, (New-Object System.Drawing.Rectangle(0,0,256,256)), $rect, [System.Drawing.GraphicsUnit]::Pixel)
  $gfx.Dispose(); $src.Dispose()
  $out.Save($dstPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $out.Dispose()
}

"START $(Get-Date -Format HH:mm:ss) - $($parts.Count) sprites" | Out-File $log -Append
$done = 0
foreach ($slug in $parts.Keys) {
  $desc = $parts[$slug]
  $enc = [System.Uri]::EscapeDataString($desc + $style)
  $u = "https://image.pollinations.ai/prompt/$enc`?width=512&height=512&nologo=true&seed=42&model=flux&enhance=false"
  $ok = $false
  foreach ($try in 1..4) {
    try {
      $tmp = "$dir\_$slug.tmp"
      Invoke-WebRequest -Uri $u -OutFile $tmp -UseBasicParsing -TimeoutSec 150 | Out-Null
      Save-Cropped "$tmp" "$dir\$slug.png"
      Remove-Item $tmp -Force -ErrorAction SilentlyContinue
      $ok = $true
      break
    } catch {
      "retry $slug (#$try): $($_.Exception.Message)" | Out-File $log -Append
      Start-Sleep 50
    }
  }
  $done++
  if ($ok) { "$(Get-Date -Format HH:mm:ss) OK $slug ($done/$($parts.Count))" | Out-File $log -Append }
  else { "$(Get-Date -Format HH:mm:ss) FAIL $slug ($done/$($parts.Count))" | Out-File $log -Append }
  Start-Sleep 46
}

# menu banner (wide pixel-art office scene)
try {
  $enc = [System.Uri]::EscapeDataString('wide cozy pixel art office room with desks computers and servers, warm cream and pastel colors, retro game background, no text')
  $u = "https://image.pollinations.ai/prompt/$enc`?width=1024&height=256&nologo=true&seed=7&model=flux&enhance=false"
  Invoke-WebRequest -Uri $u -OutFile "$dir\_banner.tmp" -UseBasicParsing -TimeoutSec 150 | Out-Null
  Save-Cropped "$dir\_banner.tmp" 'C:\GLM-game\public\assets\banner.png'
  Remove-Item "$dir\_banner.tmp" -Force -ErrorAction SilentlyContinue
  "$(Get-Date -Format HH:mm:ss) OK banner" | Out-File $log -Append
} catch { "$(Get-Date -Format HH:mm:ss) FAIL banner: $($_.Exception.Message)" | Out-File $log -Append }

"DONE $(Get-Date -Format HH:mm:ss)" | Out-File $log -Append
