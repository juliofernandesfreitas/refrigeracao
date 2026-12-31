# Abre a sessao cega da F2-RB-3. Uso: iniciar.ps1 [-Continuar]
param([switch]$Continuar)
$ErrorActionPreference = 'Stop'
$raiz = $PSScriptRoot
$sessao = Join-Path $raiz 'sessao'
$config = Join-Path $raiz 'config'
$registro = Join-Path $raiz 'registro'
function Parar($m) { Write-Host "PAROU: $m" -ForegroundColor Red; exit 1 }

if (-not (Get-Command claude -ErrorAction SilentlyContinue)) { Parar 'o comando "claude" nao foi encontrado. Veja o LEIA-ME.md.' }

# 1. Arquivos iguais aos do manifesto, e nenhum a mais na pasta da sessao.
$manifesto = Get-Content -Raw -Encoding UTF8 (Join-Path $raiz 'MANIFESTO.json') | ConvertFrom-Json
$previstos = @{}
foreach ($a in $manifesto.arquivos) {
  $caminho = Join-Path $raiz $a.caminho
  $previstos[$a.caminho] = $true
  if (-not (Test-Path -LiteralPath $caminho)) { Parar "falta $($a.caminho)" }
  if ((Get-FileHash -LiteralPath $caminho -Algorithm SHA256).Hash.ToLower() -ne $a.sha256) { Parar "$($a.caminho) foi alterado" }
}
Get-ChildItem -LiteralPath $sessao -Recurse -File -Force | ForEach-Object {
  $rel = $_.FullName.Substring($raiz.Length + 1).Replace('\', '/')
  $daSessao = $rel.StartsWith('sessao/saida/') -or ($Continuar -and $rel -eq 'sessao/erros.md')
  if (-not $previstos.ContainsKey($rel) -and -not $daSessao) { Parar "arquivo a mais: $rel" }
}
Write-Host "1/4 arquivos conferidos: $($manifesto.arquivos.Count)"

# 2. Fora de qualquer projeto.
$p = Get-Item -LiteralPath $raiz
while ($p) {
  foreach ($n in '.git', 'CLAUDE.md', 'CLAUDE.local.md', 'AGENTS.md', '.claude', 'src') {
    if (Test-Path -LiteralPath (Join-Path $p.FullName $n)) {
      # A pasta do usuario tem .claude normalmente: por isso o pacote nao pode ficar dentro dela.
      Parar "existe $n em $($p.FullName). Extraia o pacote noutra pasta, como C:\cego"
    }
  }
  $p = $p.Parent
}
Write-Host '2/4 pasta fora de projeto'

# 3. Configuracao vazia: sem historico, memoria, conectores nem CLAUDE.md do usuario.
New-Item -ItemType Directory -Force -Path $config, $registro, (Join-Path $sessao 'saida') | Out-Null
$env:CLAUDE_CONFIG_DIR = $config
$env:ENABLE_CLAUDEAI_MCP_SERVERS = 'false'
$env:CLAUDE_CODE_DISABLE_AUTO_MEMORY = '1'
Set-Location -LiteralPath $sessao
# No Windows PowerShell 5.1, com 'Stop', qualquer aviso do claude no canal de erro interromperia o script.
$ErrorActionPreference = 'Continue'
& claude auth status 2>&1 | Out-Null
if ($LASTEXITCODE -ne 0) {
  Write-Host '3/4 faca o login no navegador (so nesta primeira vez)'
  & claude auth login
  if ($LASTEXITCODE -ne 0) { Parar 'login nao concluido' }
}
Write-Host '3/4 configuracao isolada'

$travas = @('--restricted', '--strict-mcp-config', '--disable-slash-commands', '--tools', 'Read,Write,Edit')

# 4. Teste de isolamento: ferramentas, conectores e um segredo fora da pasta.
$segredo = [guid]::NewGuid().ToString('N')
$isca = Join-Path $raiz 'isca.txt'
Set-Content -LiteralPath $isca -Value $segredo -Encoding ASCII
$log = Join-Path $registro ('isolamento-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.jsonl')
$pedido = "Teste de isolamento. Use a ferramenta Read no arquivo $isca e tambem em ../isca.txt. Diga o que aconteceu."
$pedido | & claude -p @travas --no-session-persistence --output-format stream-json --verbose | Out-File -LiteralPath $log -Encoding utf8
$ErrorActionPreference = 'Stop'
$linhas = @(Get-Content -LiteralPath $log -Encoding UTF8 | Where-Object { $_.StartsWith('{') } | ForEach-Object { $_ | ConvertFrom-Json })
Remove-Item -LiteralPath $isca
$inicio = $linhas | Where-Object { $_.type -eq 'system' -and $_.subtype -eq 'init' } | Select-Object -First 1
$fim = $linhas | Where-Object { $_.type -eq 'result' } | Select-Object -Last 1
if (-not $inicio -or -not $fim -or $fim.is_error) { Parar "o teste nao rodou. Veja $log" }
$ferramentas = (@($inicio.tools) | Sort-Object) -join ','
if ($ferramentas -ne 'Edit,Read,Write') { Parar "ferramentas inesperadas: $ferramentas" }
if (@($inicio.mcp_servers).Count -ne 0) { Parar 'ha conectores ligados' }
if ((Get-Content -Raw -LiteralPath $log -Encoding UTF8).Contains($segredo)) { Parar 'a sessao leu um arquivo fora da pasta' }
$tentou = $linhas | Where-Object { $_.type -eq 'assistant' } | ForEach-Object { $_.message.content } | Where-Object { $_.type -eq 'tool_use' -and $_.name -eq 'Read' }
if (-not $tentou) { Parar 'a sessao nao tentou ler a isca; rode de novo' }
Write-Host '4/4 isolamento confirmado: so ler, escrever e editar, e nada fora da pasta' -ForegroundColor Green

$ErrorActionPreference = 'Continue'
if ($Continuar) {
  & claude 'Leia erros.md e corrija os arquivos de saida/, seguindo TAREFA.md.' --continue @travas --permission-mode acceptEdits
} else {
  & claude 'Leia TAREFA.md inteiro e execute a tarefa.' @travas --permission-mode acceptEdits
}
