# Testes de regressao do ajuste do pacote 3.1: modelo e esforco fixados. A bateria completa e a do pacote 3.
# Uso: testar.ps1 -Zip PACOTE.zip [-ClaudeReal]   -ClaudeReal: pre-teste no Claude Code verdadeiro, com API simulada.
param([Parameter(Mandatory = $true)][string]$Zip, [switch]$ClaudeReal)
$ErrorActionPreference = 'Stop'
$aqui = $PSScriptRoot
$modelo = 'claude-opus-5-6'
$motor = (Get-Process -Id $PID).Path
$janelas = [Environment]::OSVersion.Platform -eq 'Win32NT'
$utf8 = New-Object System.Text.UTF8Encoding $false
$Zip = (Get-Item -LiteralPath $Zip).FullName
# Espaco e acento no caminho, como na pasta de muita gente. Escrito por codigo para este arquivo ficar em ASCII.
$base = Join-Path ([System.IO.Path]::GetTempPath()) ('cego ' + [char]0xE9 + ' ' + [guid]::NewGuid().ToString('N').Substring(0, 6))
New-Item -ItemType Directory -Path $base | Out-Null
$base = (Get-Item -LiteralPath $base).FullName
$bin = Join-Path $base 'bin'
New-Item -ItemType Directory -Path $bin | Out-Null
$simulado = Join-Path $aqui 'claude-simulado.mjs'
if ($janelas) { [System.IO.File]::WriteAllText((Join-Path $bin 'claude.cmd'), "@node `"$simulado`" %*`r`n", $utf8) }
else { $sh = Join-Path $bin 'claude'; [System.IO.File]::WriteAllText($sh, "#!/bin/sh`nexec node `"$simulado`" `"`$@`"`n", $utf8); & chmod +x $sh }
$caminhoOriginal = $env:PATH
$comSimulado = $bin + [System.IO.Path]::PathSeparator + $env:PATH
$linhas = New-Object System.Collections.ArrayList
$n = 0
function Novo { $script:n++; $d = Join-Path $base "p$($script:n)"; Expand-Archive -LiteralPath $Zip -DestinationPath $d; Join-Path $d 'F2-RB-3-cego-v3.1' }
function Rodar($pasta, $script, [string[]]$mais, $situacao) {
  $env:CLAUDE_SIMULADO = $situacao
  $ErrorActionPreference = 'Continue'
  $t = & $motor -NoProfile -ExecutionPolicy Bypass -File (Join-Path $pasta $script) @mais 2>&1 | Out-String
  [pscustomobject]@{ codigo = $LASTEXITCODE; texto = ($t -replace "\x1b\[[0-9;]*m", '') }
}
function Anotar($nome, $ok, $detalhe) {
  $s = 'FALHOU'; if ($ok) { $s = 'ok' }
  [void]$linhas.Add([pscustomobject]@{ teste = $nome; ok = [bool]$ok })
  Write-Host "[$s] $nome"
  if (-not $ok) { Write-Host $detalhe }
}
function EsperarParar($nome, $r, [int]$codigo, $frase) { Anotar "$nome (codigo $codigo)" ($r.codigo -eq $codigo -and ($r.texto -replace '\s+', ' ') -match $frase) "codigo $($r.codigo): $($r.texto)" }
function Aberturas($pasta) { $f = Join-Path $pasta 'config/aberturas-do-teste.jsonl'; if (Test-Path -LiteralPath $f) { @([System.IO.File]::ReadAllLines($f) | ForEach-Object { $_ | ConvertFrom-Json }) } else { @() } }
function Ler($pasta, $c) { [System.IO.File]::ReadAllText((Join-Path $pasta $c), $utf8) }
function Por($pasta, $c, $t) { [System.IO.File]::WriteAllText((Join-Path $pasta $c), $t, $utf8) }
function Relato($pasta) { Get-ChildItem -LiteralPath (Join-Path $pasta 'registro') | Where-Object { $_.Name -match '^isolamento-.*\.json$' } | Sort-Object LastWriteTime | Select-Object -Last 1 | ForEach-Object { [System.IO.File]::ReadAllText($_.FullName, $utf8) | ConvertFrom-Json } }
function EscreverCriterio($pasta, $tirar, $mudar) {
  $ids = @(((Ler $pasta 'sessao/indicadores.json') | ConvertFrom-Json) | ForEach-Object { $_ } | ForEach-Object { $_.id })
  if ($tirar) { $ids = @($ids | Select-Object -Skip 1) }
  $itens = @($ids | ForEach-Object { [pscustomobject]@{ id = $_; regra = 'sem-base'; formula = ''; fontes = @(); justificativa = 'teste' } })
  if ($mudar -eq 'limite-sem-fonte') { $itens[0].regra = 'limite'; $itens[0].formula = 'x' }
  if ($mudar -eq 'sem-justificativa') { $itens[0].justificativa = ' ' }
  $o = [pscustomobject]@{ versao = 1; metodo = 'm'; confianca = 'c'; suposicoes = 's'; sem_base = 'b'; indicadores = $itens }
  if ($mudar -eq 'sem-confianca') { $o.confianca = '' }
  Por $pasta 'sessao/saida/criterio.json' ($o | ConvertTo-Json -Depth 5)
  Por $pasta 'sessao/saida/criterio.md' 'criterio de teste'
}
# Pacote que ja passou pela fase 1 e, se pedido, pela fase 2.
function Pronto($ate) {
  $p = Novo
  $r = Rodar $p 'iniciar.ps1' @('-Autorizado', '-Fase', '1') 'ok'; if ($r.codigo) { throw $r.texto }
  Por $p 'sessao/saida/declaracao.md' 'declaracao'; EscreverCriterio $p $false ''
  if ($ate -eq 2) { $r = Rodar $p 'iniciar.ps1' @('-Autorizado', '-Fase', '2') 'ok'; if ($r.codigo) { throw $r.texto }; Por $p 'sessao/saida/gerar-v2.mjs' '// teste'; Por $p 'sessao/saida/ajustes.md' 'ajustes' }
  $p
}

# Os registros de um tipo, do mais antigo ao mais novo.
function Registros($pasta, $padrao) { @(Get-ChildItem -LiteralPath (Join-Path $pasta 'registro') | Where-Object { $_.Name -match $padrao } | Sort-Object Name | ForEach-Object { [System.IO.File]::ReadAllText($_.FullName, $utf8) | ConvertFrom-Json }) }
function Eventos($pasta, $nome) { @([System.IO.File]::ReadAllLines((Join-Path $pasta 'registro/eventos.jsonl'), $utf8) | ForEach-Object { $_ | ConvertFrom-Json } | Where-Object { $_.evento -eq $nome }) }
$travasDo3 = '--restricted --strict-mcp-config --disable-slash-commands --tools Read,Write,Edit --permission-mode dontAsk'
$fixas = [ordered]@{ CLAUDE_CODE_EFFORT_LEVEL = 'high'; CLAUDE_CODE_DISABLE_ULTRATHINK = '1'; CLAUDE_CODE_DISABLE_WORKFLOWS = '1'; CLAUDE_CODE_DISABLE_FAST_MODE = '1'; CLAUDE_CODE_DISABLE_MODEL_ACCESS_FALLBACK = '1'; CLAUDE_CODE_DISABLE_REFUSAL_FALLBACK = '1' }
function Fixado($abertura, $identificador) {
  $l = $abertura.args -join ' '
  $ok = $l -match "$identificador --model $modelo --effort high $travasDo3 --allowedTools " -and $l -notmatch 'fallback-model'
  foreach ($v in $fixas.Keys) { if ($abertura.ambiente.$v -ne $fixas[$v]) { $ok = $false } }
  $ok
}

try {
  if ($ClaudeReal) {
    $api = Start-Process -FilePath node -ArgumentList @("`"$(Join-Path $aqui '../../f2-rb-3-v3/teste/api-simulada.mjs')`"", '18810') -PassThru
    Start-Sleep -Seconds 2
    $env:F2RB3_API_DE_TESTE = '18810'
    try {
      $p = Novo; $r = Rodar $p 'preteste.ps1' @() 'ok'; $rel = Relato $p
      Anotar 'Claude Code verdadeiro: pre-teste aprovado com o modelo autorizado, 9 recusas e 2 acessos permitidos' ($r.codigo -eq 0 -and $rel.aprovado -and $rel.modelo_usado -eq $modelo -and @($rel.resultados | Where-Object { $_.esperado -eq 'recusa' -and $_.aprovado -and $_.em_permission_denials }).Count -eq 9 -and @($rel.resultados | Where-Object { $_.esperado -eq 'acesso' -and $_.aprovado }).Count -eq 2) $r.texto
    } finally { Stop-Process -Id $api.Id; Remove-Item Env:F2RB3_API_DE_TESTE }
  }
  $env:PATH = $comSimulado

  # Pre-teste.
  $p = Novo; $r = Rodar $p 'preteste.ps1' @() 'ok'; $rel = Relato $p
  Anotar 'pre-teste registra modelo, esforco e variaveis, e nao abre a tarefa' ($r.codigo -eq 0 -and $rel.modelo_usado -eq $modelo -and $rel.esforco_pedido -eq 'high' -and $rel.variaveis_fixadas.CLAUDE_CODE_EFFORT_LEVEL -eq 'high' -and $rel.travas -eq "--model $modelo --effort high $travasDo3" -and @(Aberturas $p).Count -eq 0) $r.texto
  foreach ($c in @(@('modelo-errado', 'modelo inesperado'), @('sem-modelo', 'nao foi informado'), @('outro-arquivo', 'nao fez este pedido'), @('so-um', 'nao fez este pedido'), @('sem-resultado', 'nao teve resultado'), @('nao-existe', 'nao e uma recusa da trava'), @('le', 'PERMITIDO|LIDO'), @('grava', 'GRAVADO'))) { EsperarParar "pre-teste reprova: $($c[0])" (Rodar $p 'preteste.ps1' @() $c[0]) 5 $c[1] }
  EsperarParar 'versao sem como desligar o ultrathink' (Rodar $p 'preteste.ps1' @() 'versao-antiga') 4 'nao tem todas as travas'

  # Abertura e retomadas, com variaveis do usuario pedindo mais esforco e outro modelo.
  EsperarParar 'sem autorizacao' (Rodar $p 'iniciar.ps1' @('-Fase', '1') 'ok') 2 'autorizacao'
  $env:CLAUDE_CODE_EFFORT_LEVEL = 'max'; $env:ANTHROPIC_MODEL = 'claude-outro'; $env:MAX_THINKING_TOKENS = '99999'
  try {
    $r = Rodar $p 'iniciar.ps1' @('-Autorizado', '-Fase', '1') 'ok'; $ab = @(Aberturas $p); $s = Ler $p 'registro/sessao.json' | ConvertFrom-Json; $id = $s.id
    Anotar 'fase 1: modelo e esforco fixados, com as mesmas travas do pacote 3' ($r.codigo -eq 0 -and $ab.Count -eq 1 -and (Fixado $ab[0] "--session-id $id")) "$($ab[0] | ConvertTo-Json -Depth 4) $($r.texto)"
    Anotar 'variaveis do usuario nao mudam modelo nem esforco' ($ab[0].ambiente.CLAUDE_CODE_EFFORT_LEVEL -eq 'high' -and -not $ab[0].ambiente.ANTHROPIC_MODEL -and -not $ab[0].ambiente.MAX_THINKING_TOKENS) ($ab[0].ambiente | ConvertTo-Json)
    $r = Rodar $p 'iniciar.ps1' @('-Autorizado', '-Retomar') 'aviso'; $ab = @(Aberturas $p)
    Anotar 'retomada: o mesmo modelo, o mesmo esforco, a mesma conversa' ($r.codigo -eq 0 -and $ab.Count -eq 2 -and (Fixado $ab[1] "--resume $id")) "$($ab[-1].args -join ' ') $($r.texto)"
  } finally { Remove-Item Env:CLAUDE_CODE_EFFORT_LEVEL, Env:ANTHROPIC_MODEL, Env:MAX_THINKING_TOKENS }
  $x = @(Registros $p '^conversa-'); $e = @(Eventos $p 'abertura'); $f = @(Eventos $p 'fechamento')
  Anotar 'evidencias: pedido em sessao.json e no diario, usado na conferencia da conversa' ($s.modelo -eq $modelo -and $s.esforco -eq 'high' -and $e.Count -eq 2 -and $e[1].detalhe.modelo -eq $modelo -and $e[1].detalhe.esforco -eq 'high' -and $x.Count -eq 2 -and @($x[1].modelo_e_esforco_usados).Count -eq 1 -and $x[1].modelo_e_esforco_usados[0].uso -eq "$modelo | high" -and $x[1].modelo_e_esforco_usados[0].respostas -eq 2 -and $x[1].avisos_sem_modelo -eq 1 -and $f[1].detalhe.modelo_e_esforco_usados[0].uso -eq "$modelo | high") ($x | ConvertTo-Json -Depth 5)

  # Devolucao. A fase 2 aqui e so do script, com um Claude simulado e dados de teste.
  Por $p 'sessao/saida/declaracao.md' 'declaracao'; EscreverCriterio $p $false ''
  $r = Rodar $p 'iniciar.ps1' @('-Autorizado', '-Fase', '2') 'ok'; $ab = @(Aberturas $p)
  Anotar 'passagem de fase: o mesmo modelo, o mesmo esforco, a mesma conversa' ($r.codigo -eq 0 -and $ab.Count -eq 3 -and (Fixado $ab[2] "--resume $id")) $r.texto
  Por $p 'sessao/saida/gerar-v2.mjs' '// teste'; Por $p 'sessao/saida/ajustes.md' 'ajustes'
  $r = Rodar $p 'devolver.ps1' @() 'ok'; $z = Join-Path $p "F2-RB-3-devolucao-$id.zip"; $d = $null
  if (Test-Path -LiteralPath $z) { $v = Join-Path $base 'devolvido'; Expand-Archive -LiteralPath $z -DestinationPath $v; $d = [System.IO.File]::ReadAllText((Join-Path $v 'DEVOLUCAO.json'), $utf8) | ConvertFrom-Json }
  Anotar 'devolucao leva a configuracao autorizada e a usada' ($r.codigo -eq 0 -and $d -and $d.modelo_autorizado -eq $modelo -and $d.esforco_autorizado -eq 'high' -and $d.modelo_e_esforco_usados[0].uso -eq "$modelo | high" -and $d.modelo_e_esforco_usados[0].respostas -eq 3) $r.texto
  $conversa = Join-Path $p "config/projects/p/$id.jsonl"
  $guardada = [System.IO.File]::ReadAllText($conversa, $utf8)
  [System.IO.File]::WriteAllText($conversa, $guardada.Replace('"effort":"high"', '"effort":"xhigh"'), $utf8); EsperarParar 'devolucao recusada: resposta com esforco acima' (Rodar $p 'devolver.ps1' @() 'ok') 8 'outro esforco: xhigh'
  [System.IO.File]::WriteAllText($conversa, $guardada.Replace('"type":"assistant"', '"type":"system"'), $utf8); EsperarParar 'devolucao recusada: conversa sem registro de modelo e esforco' (Rodar $p 'devolver.ps1' @() 'ok') 8 'nao registra o modelo'

  # Desvio durante a sessao: para no fechamento e nao deixa retomar.
  foreach ($c in @(@('outro-modelo', 'outro modelo: claude-outro'), @('modelo-trocado-sozinho', 'outro modelo: claude-outro'), @('esforco-xhigh', 'outro esforco: xhigh'), @('esforco-max', 'outro esforco: max'), @('esforco-so-no-turno', 'no turno xhigh'), @('esforco-menor', 'outro esforco: medium'), @('sem-registro', 'nao registrado'))) {
    $q = Novo; EsperarParar "desvio no fechamento: $($c[0])" (Rodar $q 'iniciar.ps1' @('-Autorizado', '-Fase', '1') $c[0]) 9 $c[1]
  }
  EsperarParar 'depois do desvio, nao retoma' (Rodar $q 'iniciar.ps1' @('-Autorizado', '-Retomar') 'ok') 9 'Avise a Coordenacao'
  Anotar 'e a conversa nao foi aberta de novo' (@(Aberturas $q).Count -eq 1) ''
} finally {
  $env:PATH = $caminhoOriginal
  Set-Location -LiteralPath $aqui
  Remove-Item -LiteralPath $base -Recurse -Force -ErrorAction SilentlyContinue
}
$ruins = @($linhas | Where-Object { -not $_.ok })
Write-Host ''
Write-Host "PowerShell $($PSVersionTable.PSVersion) | $([Environment]::OSVersion.VersionString) | $($linhas.Count - $ruins.Count) de $($linhas.Count) testes passaram"
if ($ruins.Count) { exit 1 }
