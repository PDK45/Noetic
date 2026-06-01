Add-Type -AssemblyName System.Drawing

New-Item -ItemType Directory -Path "icons" -Force | Out-Null

$srcPath = "C:\Users\Dk\.gemini\antigravity\brain\e695edf8-63e0-4f23-b227-52a60dfcda77\noetic_icon_1780320234185.png"
$src = [System.Drawing.Image]::FromFile($srcPath)

$sizes = @(16, 32, 48, 128)

foreach ($size in $sizes) {
    $bmp = New-Object System.Drawing.Bitmap($size, $size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.DrawImage($src, 0, 0, $size, $size)
    $g.Dispose()
    $destPath = Join-Path "icons" ("icon" + $size + ".png")
    $bmp.Save($destPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    Write-Host "Generated $destPath"
}

$src.Dispose()
Write-Host "All icons generated successfully!"
