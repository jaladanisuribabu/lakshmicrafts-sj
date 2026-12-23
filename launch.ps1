param(
  [int]$Port = 8765,
  [switch]$NoBrowser
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$prefix = "http://localhost:$Port/"

$mimeTypes = @{
  '.html' = 'text/html; charset=utf-8'
  '.htm'  = 'text/html; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.js'   = 'application/javascript; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.md'   = 'text/markdown; charset=utf-8'
  '.txt'  = 'text/plain; charset=utf-8'
  '.jpg'  = 'image/jpeg'
  '.jpeg' = 'image/jpeg'
  '.png'  = 'image/png'
  '.webp' = 'image/webp'
  '.svg'  = 'image/svg+xml'
  '.ico'  = 'image/x-icon'
  '.woff' = 'font/woff'
  '.woff2'= 'font/woff2'
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($prefix)
try {
  $listener.Start()
} catch {
  Write-Host "Port $Port is busy or unavailable. Try: .\launch.ps1 -Port 8766" -ForegroundColor Red
  throw
}

Write-Host ""
Write-Host "=====================================================" -ForegroundColor DarkYellow
Write-Host "  lakshmicrafts.sj Studio Server Running" -ForegroundColor White
Write-Host "  Root URL:      $prefix" -ForegroundColor Cyan
Write-Host "  All 30 Pages:  ${prefix}index.html?directory=1" -ForegroundColor Cyan
Write-Host "  Desktop Home:  ${prefix}screens/studio-home/StudioHome.html" -ForegroundColor Gray
Write-Host "  Mobile Home:   ${prefix}screens/studio-home-mobile/StudioHomeMobile.html" -ForegroundColor Gray
Write-Host "  Admin Suite:   ${prefix}screens/admin-dashboard/AdminDashboard.html" -ForegroundColor Gray
Write-Host "  Press Ctrl+C to stop the server." -ForegroundColor DarkGray
Write-Host "=====================================================" -ForegroundColor DarkYellow
Write-Host ""

if (-not $NoBrowser) {
  Start-Process "${prefix}index.html?directory=1"
}

try {
  while ($listener.IsListening) {
    $context = $listener.GetContext()
    $request = $context.Request
    $response = $context.Response

    try {
      $relPath = [System.Uri]::UnescapeDataString($request.Url.AbsolutePath.TrimStart('/'))
      if ([string]::IsNullOrWhiteSpace($relPath)) {
        $relPath = 'index.html'
      }
      $relPath = $relPath -replace '/', '\'
      $fullPath = [System.IO.Path]::GetFullPath((Join-Path $root $relPath))

      if (-not $fullPath.StartsWith($root, [System.StringComparison]::OrdinalIgnoreCase)) {
        $response.StatusCode = 403
        $bytes = [System.Text.Encoding]::UTF8.GetBytes('Forbidden')
        $response.OutputStream.Write($bytes, 0, $bytes.Length)
      } elseif (Test-Path -LiteralPath $fullPath -PathType Leaf) {
        $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
        $response.ContentType = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { 'application/octet-stream' }
        $response.AddHeader('Cache-Control', 'no-cache')
        $bytes = [System.IO.File]::ReadAllBytes($fullPath)
        $response.ContentLength64 = $bytes.Length
        $response.OutputStream.Write($bytes, 0, $bytes.Length)
      } else {
        $response.StatusCode = 404
        $bytes = [System.Text.Encoding]::UTF8.GetBytes("Not found: $relPath")
        $response.ContentType = 'text/plain; charset=utf-8'
        $response.OutputStream.Write($bytes, 0, $bytes.Length)
      }
    } finally {
      $response.OutputStream.Close()
    }
  }
} finally {
  $listener.Stop()
  $listener.Close()
}
