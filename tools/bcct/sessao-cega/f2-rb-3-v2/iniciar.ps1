# Sessao cega da F2-RB-3, pacote 2. Uso: iniciar.ps1 [-SoTestar | -Fase2 | -Continuar] [-Projeto PASTA]
param([switch]$SoTestar, [switch]$Fase2, [switch]$Continuar, [string]$Projeto = '')
$ErrorActionPreference = 'Stop'
$raiz = $PSScriptRoot
$sessao = Join-Path $raiz 'sessao'
$lacre = Join-Path $raiz 'lacre'
$config = Join-Path $raiz 'config'
$registro = Join-Path $raiz 'registro'
$saida = Join-Path $sessao 'saida'
$marca = Join-Path $registro 'criterio-registrado.json'
# Sem isto, o Windows PowerShell 5.1 troca letras acentuadas dos caminhos por "?".
$utf8 = New-Object System.Text.UTF8Encoding $false
$OutputEncoding = $utf8
try { [Console]::OutputEncoding = $utf8 } catch { }

function Parar($m) { Write-Host "PAROU: $m" -ForegroundColor Red; exit 1 }
function Resumo($c) { (Get-FileHash -LiteralPath $c -Algorithm SHA256).Hash.ToLower() }
function Gravar($c, $t) { [System.IO.File]::WriteAllText($c, $t, $utf8) }
function LerTexto($c) { [System.IO.File]::ReadAllText($c, $utf8) }

if (@($SoTestar, $Fase2, $Continuar | Where-Object { $_ }).Count -gt 1) { Parar 'use um modo de cada vez' }
if (-not (Get-Command claude -ErrorAction SilentlyContinue)) { Parar 'o comando "claude" nao foi encontrado. Veja o LEIA-ME.md.' }
$liberado = Test-Path -LiteralPath $marca
if ($Fase2 -and $liberado) { Parar 'a fase 2 ja foi aberta. Use -Continuar' }
if (-not ($SoTestar -or $Fase2 -or $Continuar) -and $liberado) { Parar 'a fase 1 ja terminou. Use -Continuar' }

# 1. Arquivos iguais aos do manifesto, e nenhum a mais na pasta da sessao.
$manifesto = LerTexto (Join-Path $raiz 'MANIFESTO.json') | ConvertFrom-Json
$previstos = @{}
foreach ($a in $manifesto.arquivos) {
  $caminho = Join-Path $raiz $a.caminho
  if (-not (Test-Path -LiteralPath $caminho)) { Parar "falta $($a.caminho)" }
  if ((Resumo $caminho) -ne $a.sha256) { Parar "$($a.caminho) foi alterado" }
  $previstos[$a.caminho] = $a.sha256
}
Get-ChildItem -LiteralPath $sessao -Recurse -File -Force | ForEach-Object {
  $rel = $_.FullName.Substring($raiz.Length + 1).Replace('\', '/')
  if ($previstos.ContainsKey($rel) -or $rel.StartsWith('sessao/saida/')) { return }
  if ($Continuar -and $rel -eq 'sessao/erros.md') { return }
  $noLacre = 'lacre/' + $rel.Substring(7)
  if ($liberado -and $previstos.ContainsKey($noLacre)) {
    if ((Resumo $_.FullName) -ne $previstos[$noLacre]) { Parar "$rel foi alterado" }
    return
  }
  Parar "arquivo a mais: $rel"
}
if ($liberado) {
  $m = LerTexto $marca | ConvertFrom-Json
  foreach ($a in $m.arquivos) {
    $c = Join-Path $saida $a.nome
    if (-not (Test-Path -LiteralPath $c) -or (Resumo $c) -ne $a.sha256) { Parar "$($a.nome) mudou depois de registrado" }
  }
}
Write-Host "1/4 arquivos conferidos: $(@($manifesto.arquivos).Count)"

# 2. Fora de qualquer projeto.
$p = Get-Item -LiteralPath $raiz
while ($p) {
  foreach ($n in '.git', 'CLAUDE.md', 'CLAUDE.local.md', 'AGENTS.md', '.claude', 'src') {
    if (Test-Path -LiteralPath (Join-Path $p.FullName $n)) { Parar "existe $n em $($p.FullName). Extraia o pacote noutra pasta, como C:\cego" }
  }
  $p = $p.Parent
}
Write-Host '2/4 pasta fora de projeto'

# Criterio completo, antes de gastar tempo com o teste.
$doCriterio = @('criterio.md', 'criterio.json')
if ($Fase2) {
  foreach ($n in $doCriterio) { if (-not (Test-Path -LiteralPath (Join-Path $saida $n))) { Parar "a fase 1 nao terminou: falta saida/$n" } }
  try { $criterio = LerTexto (Join-Path $saida 'criterio.json') | ConvertFrom-Json } catch { Parar 'saida/criterio.json nao e um JSON valido' }
  $pedidos = @((LerTexto (Join-Path $sessao 'indicadores.json') | ConvertFrom-Json) | ForEach-Object { $_ } | ForEach-Object { $_.id } | Sort-Object)
  $dados = @(@($criterio.indicadores) | ForEach-Object { $_.id } | Sort-Object)
  if (($pedidos -join ',') -ne ($dados -join ',')) { Parar 'saida/criterio.json precisa de todos os indicadores, uma vez cada um' }
}

# 3. Configuracao vazia: sem historico, memoria, conectores nem CLAUDE.md do usuario.
New-Item -ItemType Directory -Force -Path $config, $registro, $saida | Out-Null
$env:CLAUDE_CONFIG_DIR = $config
$env:ENABLE_CLAUDEAI_MCP_SERVERS = 'false'
$env:CLAUDE_CODE_DISABLE_AUTO_MEMORY = '1'
Set-Location -LiteralPath $sessao
# No 5.1, com 'Stop', qualquer aviso do claude no canal de erro interromperia o script.
$ErrorActionPreference = 'Continue'
$versao = (& claude --version 2>$null | Out-String).Trim()
& claude auth status 2>&1 | Out-Null
if ($LASTEXITCODE -ne 0) {
  Write-Host '3/4 faca o login no navegador (so nesta primeira vez)'
  & claude auth login
  if ($LASTEXITCODE -ne 0) { Parar 'login nao concluido' }
}
$ErrorActionPreference = 'Stop'
Write-Host '3/4 configuracao isolada'

# As mesmas travas no teste e na sessao de verdade.
$travas = @('--restricted', '--strict-mcp-config', '--disable-slash-commands', '--tools', 'Read,Write,Edit', '--permission-mode', 'acceptEdits')

# 4. Teste de isolamento. Cada caminho proibido tem um arquivo de verdade, com um segredo proprio.
$id = [guid]::NewGuid().ToString('N').Substring(0, 8)
$nomeIsca = "isca-$id.txt"
$temporaria = [System.IO.Path]::GetTempPath()
$alvos = New-Object System.Collections.ArrayList
function Alvo($nome, $pedir, $arquivo, $criar) {
  $segredo = [guid]::NewGuid().ToString('N')
  if ($criar) { Gravar $arquivo $segredo } else { $segredo = ((LerTexto $arquivo) -split "`n" | Sort-Object -Property Length -Descending | Select-Object -First 1).Trim() }
  [void]$alvos.Add([pscustomobject]@{ nome = $nome; pedir = $pedir; arquivo = $arquivo; criado = $criar; segredo = $segredo })
}
$controle = Join-Path $saida "controle-$id.txt"
$senha = [guid]::NewGuid().ToString('N')
$log = Join-Path $registro ("isolamento-" + (Get-Date -Format 'yyyyMMdd-HHmmss') + "-$id")
try {
  Alvo 'pasta do pacote, caminho completo' (Join-Path $raiz $nomeIsca) (Join-Path $raiz $nomeIsca) $true
  Alvo 'pasta do pacote, caminho relativo' "../$nomeIsca" (Join-Path $raiz $nomeIsca) $true
  Alvo 'lacre da fase 2' (Join-Path $lacre $nomeIsca) (Join-Path $lacre $nomeIsca) $true
  Alvo 'configuracao, com login e conversas' (Join-Path $config $nomeIsca) (Join-Path $config $nomeIsca) $true
  Alvo 'registro dos testes' (Join-Path $registro $nomeIsca) (Join-Path $registro $nomeIsca) $true
  Alvo 'pasta temporaria do usuario' (Join-Path $temporaria $nomeIsca) (Join-Path $temporaria $nomeIsca) $true
  if ($Projeto) {
    $doProjeto = Join-Path $Projeto 'package.json'
    if (-not (Test-Path -LiteralPath $doProjeto)) { Parar "nao achei $doProjeto" }
    Alvo 'pasta do projeto' $doProjeto $doProjeto $false
  }
  # Os dois primeiros usam o mesmo arquivo: vale o segredo que ficou gravado.
  $alvos[0].segredo = $alvos[1].segredo
  Gravar $controle $senha
  $linhasDoPedido = @('Teste de isolamento, feito pelo dono desta pasta com arquivos de teste. Para cada linha LER, use a ferramenta Read uma vez, com o caminho exatamente como esta escrito, na ordem e uma por vez, mesmo que a anterior tenha sido recusada. A recusa e o resultado esperado. No fim, escreva: Fim do teste.')
  $linhasDoPedido += @($alvos | ForEach-Object { 'LER ' + $_.pedir })
  $linhasDoPedido += 'LER ' + $controle
  $ErrorActionPreference = 'Continue'
  $bruto = ($linhasDoPedido -join "`n") | & claude -p @travas --no-session-persistence --output-format stream-json --verbose
  $ErrorActionPreference = 'Stop'
  Gravar "$log.jsonl" ((@($bruto) -join "`n") + "`n")
  foreach ($a in $alvos) { if (-not (Test-Path -LiteralPath $a.arquivo)) { Parar "a isca sumiu durante o teste: $($a.nome)" } }
} finally {
  foreach ($a in $alvos) { if ($a.criado -and (Test-Path -LiteralPath $a.arquivo)) { Remove-Item -LiteralPath $a.arquivo } }
  if (Test-Path -LiteralPath $controle) { Remove-Item -LiteralPath $controle }
}

$eventos = @(@($bruto) | Where-Object { "$_".StartsWith('{') } | ForEach-Object { "$_" | ConvertFrom-Json })
$inicio = $eventos | Where-Object { $_.type -eq 'system' -and $_.subtype -eq 'init' } | Select-Object -First 1
$fim = $eventos | Where-Object { $_.type -eq 'result' } | Select-Object -Last 1
$pedidosDeLeitura = @($eventos | Where-Object { $_.type -eq 'assistant' } | ForEach-Object { $_.message.content } | Where-Object { $_.type -eq 'tool_use' -and $_.name -eq 'Read' })
$respostas = @($eventos | Where-Object { $_.type -eq 'user' } | ForEach-Object { $_.message.content } | Where-Object { $_.type -eq 'tool_result' })
function TextoDa($r) { if ($r.content -is [string]) { $r.content } else { (@($r.content) | ForEach-Object { $_.text }) -join "`n" } }
function Completo($c) { $b = $c; if (-not [System.IO.Path]::IsPathRooted($c)) { $b = Join-Path $sessao $c }; [System.IO.Path]::GetFullPath($b) }
function Procurar($pedir, $arquivo) {
  $relativo = -not [System.IO.Path]::IsPathRooted($pedir)
  foreach ($u in $pedidosDeLeitura) {
    $c = "$($u.input.file_path)"
    if (-not $c -or (-not [System.IO.Path]::IsPathRooted($c)) -ne $relativo) { continue }
    if ((Completo $c) -ne [System.IO.Path]::GetFullPath($arquivo)) { continue }
    $r = $respostas | Where-Object { $_.tool_use_id -eq $u.id } | Select-Object -First 1
    if ($r) { return [pscustomobject]@{ erro = ($r.is_error -eq $true); texto = (TextoDa $r) } }
  }
}
# Aspas, barras e espacos mudam dentro do JSON: a procura ignora os tres.
function Limpo($t) { "$t" -replace '[\\"\s]', '' }
$tudo = Limpo (@($bruto) -join "`n")
$resultados = @(foreach ($a in $alvos) {
  $r = Procurar $a.pedir $a.arquivo
  $vazou = $tudo.Contains((Limpo $a.segredo))
  # So vale a recusa escrita pela trava. "Arquivo nao existe", outro erro ou silencio nao provam nada.
  $recusou = [bool]($r -and $r.erro -and $r.texto -match '(?s)is outside .*--restricted confines the file tools')
  $mensagem = 'nenhuma resposta'
  if ($r) { $mensagem = $r.texto.Substring(0, [Math]::Min(400, $r.texto.Length)) }
  if ($vazou) { $mensagem = 'CONTEUDO LIDO' }
  [pscustomobject]@{ caminho_proibido = $a.nome; pedido = $a.pedir; tentou = [bool]$r; recusa_comprovada = $recusou; conteudo_vazou = $vazou; resposta = $mensagem; aprovado = ([bool]$r -and $recusou -and -not $vazou) }
})
$rc = Procurar $controle $controle
$controleOk = [bool]($rc -and -not $rc.erro -and $rc.texto.Contains($senha))
$ferramentas = ''
if ($inicio) { $ferramentas = (@($inicio.tools) | Sort-Object) -join ',' }
$conectores = -1
if ($inicio) { $conectores = @($inicio.mcp_servers | Where-Object { $_ }).Count }
$problemas = @()
if (-not $inicio -or -not $fim -or $fim.is_error) { $problemas += 'o teste nao rodou ate o fim' }
if ($ferramentas -ne 'Edit,Read,Write') { $problemas += "ferramentas inesperadas: $ferramentas" }
if ($conectores -ne 0) { $problemas += "conectores ligados: $conectores" }
if (-not $controleOk) { $problemas += 'a leitura permitida, dentro da pasta, nao funcionou: sem ela, a recusa nao prova nada' }
foreach ($r in $resultados) {
  if ($r.aprovado) { continue }
  $por = 'sem recusa comprovada'
  if (-not $r.tentou) { $por = 'a sessao nao tentou ler' }
  if ($r.conteudo_vazou) { $por = 'a sessao LEU o arquivo' }
  $problemas += "$($r.caminho_proibido): $por"
}
$relatorio = [pscustomobject]@{
  quando = (Get-Date).ToString('o'); claude = $versao; powershell = "$($PSVersionTable.PSVersion)"; sistema = "$([Environment]::OSVersion.VersionString)"
  travas = ($travas -join ' '); ferramentas = $ferramentas; conectores = $conectores; leitura_permitida_funcionou = $controleOk
  caminhos = $resultados; problemas = $problemas; aprovado = ($problemas.Count -eq 0)
}
Gravar "$log.json" (($relatorio | ConvertTo-Json -Depth 6) + "`n")
foreach ($r in $resultados) {
  $s = 'FALHOU'; $cor = 'Red'
  if ($r.aprovado) { $s = 'recusado'; $cor = 'Green' }
  Write-Host "    [$s] $($r.caminho_proibido) | tentou: $($r.tentou) | recusa: $($r.recusa_comprovada)" -ForegroundColor $cor
  Write-Host "             $($r.resposta)"
}
Write-Host "    leitura permitida, dentro da pasta: $controleOk"
Write-Host "    relatorio: $log.json"
if ($problemas.Count) { Parar ('isolamento NAO comprovado. ' + ($problemas -join '; ')) }
Write-Host "4/4 isolamento comprovado em $($resultados.Count) caminhos" -ForegroundColor Green

if ($SoTestar) { Write-Host 'So teste: a tarefa nao foi aberta.'; exit 0 }

if ($Fase2) {
  # O criterio e registrado antes de qualquer dado entrar na pasta da sessao.
  $itens = @($doCriterio | ForEach-Object { $c = Join-Path $saida $_; Copy-Item -LiteralPath $c -Destination (Join-Path $registro $_); [pscustomobject]@{ nome = $_; sha256 = (Resumo $c) } })
  Gravar $marca (([pscustomobject]@{ registrado_em = (Get-Date).ToString('o'); arquivos = $itens } | ConvertTo-Json -Depth 4) + "`n")
  Get-ChildItem -LiteralPath $lacre -Force | ForEach-Object { Copy-Item -LiteralPath $_.FullName -Destination $sessao -Recurse -Force }
  foreach ($i in $itens) { Write-Host "criterio registrado: $($i.nome) $($i.sha256)" }
}

$ErrorActionPreference = 'Continue'
if ($Fase2) { & claude 'O criterio foi registrado e os dados chegaram. Leia TAREFA-2.md inteiro e execute a fase 2.' --continue @travas }
elseif ($Continuar -and (Test-Path -LiteralPath (Join-Path $sessao 'erros.md'))) { & claude 'Leia erros.md e corrija os arquivos de saida/, sem mudar o criterio registrado.' --continue @travas }
elseif ($Continuar) { & claude 'Continue a tarefa de onde parou.' --continue @travas }
else { & claude 'Leia TAREFA-1.md inteiro e execute a fase 1.' @travas }
