# Junta a saida e os registros da sessao cega, sem o login.
$ErrorActionPreference = 'Stop'
$raiz = $PSScriptRoot
$saida = Join-Path $raiz 'sessao/saida'
foreach ($n in 'criterio.md', 'criterio.json', 'gerar-v2.mjs', 'ajustes.md', 'declaracao.md') {
  if (-not (Test-Path -LiteralPath (Join-Path $saida $n))) { Write-Host "AVISO: falta saida/$n" -ForegroundColor Yellow }
}
$tmp = Join-Path $raiz 'devolucao-tmp'
if (Test-Path -LiteralPath $tmp) { Remove-Item -Recurse -Force -LiteralPath $tmp }
New-Item -ItemType Directory -Path $tmp, (Join-Path $tmp 'conversa') | Out-Null
Copy-Item -Recurse -LiteralPath $saida -Destination (Join-Path $tmp 'saida')
Copy-Item -Recurse -LiteralPath (Join-Path $raiz 'registro') -Destination (Join-Path $tmp 'registro')
Copy-Item -LiteralPath (Join-Path $raiz 'MANIFESTO.json') -Destination $tmp
$conversas = Join-Path $raiz 'config/projects'
if (Test-Path -LiteralPath $conversas) { Get-ChildItem -LiteralPath $conversas -Recurse -File -Filter *.jsonl | Copy-Item -Destination (Join-Path $tmp 'conversa') }
$zip = Join-Path $raiz 'F2-RB-3-devolucao.zip'
Compress-Archive -Path (Join-Path $tmp '*') -DestinationPath $zip -Force
Remove-Item -Recurse -Force -LiteralPath $tmp
Write-Host "Pronto: $zip"
Write-Host ('SHA-256: ' + (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash.ToLower())
