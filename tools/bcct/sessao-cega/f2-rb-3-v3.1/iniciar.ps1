# Abre ou retoma a conversa da tarefa. So com autorizacao expressa do Julio.
# Uso: iniciar.ps1 -Autorizado -Fase 1 | -Autorizado -Fase 2 | -Autorizado -Retomar
param([switch]$Autorizado, [int]$Fase = 0, [switch]$Retomar, [string]$Projeto = '')
. (Join-Path $PSScriptRoot 'comum.ps1')
if (-not $Autorizado) { Parar 2 'a tarefa so comeca com a autorizacao do Julio. Para testar sem abrir, use o preteste.ps1' }
if ([bool]$Retomar -eq ($Fase -in 1, 2)) { Parar 2 'use -Fase 1, -Fase 2 ou -Retomar' }
$atual = FaseAtual
$existe = Test-Path -LiteralPath $arquivoDaSessao
if ($Fase -eq 1 -and $existe) { Parar 7 'a conversa ja foi criada. Use -Retomar' }
if ($Fase -ne 1 -and -not $existe) { Parar 7 'a conversa ainda nao existe. Comece com -Fase 1' }
if ($Fase -eq 2 -and $atual -eq 2) { Parar 7 'a fase 2 ja foi aberta. Use -Retomar' }

# Um identificador para a conversa inteira, criado uma vez e usado em todas as aberturas.
if ($existe) { $id = (LerTexto $arquivoDaSessao | ConvertFrom-Json).id } else { $id = [guid]::NewGuid().ToString() }
if ($id -notmatch '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$') { Parar 7 'registro/sessao.json nao tem um identificador valido' }
if ($existe) {
  $x = ExaminarConversa $id
  if ($x.encerrada_pela_sessao) { Parar 7 'a propria sessao encerrou a conversa (EndConversation). Ela nao pode ser retomada: avise a Coordenacao' }
  $temConversa = @(Conversas).Count -gt 0
  if ($x.desvios_de_configuracao.Count) { Parar 9 ('a conversa ja tem resposta fora da configuracao autorizada. Avise a Coordenacao: ' + ($x.desvios_de_configuracao -join '; ')) }
  if ($temConversa -and $x.problemas.Count) { Parar 7 ($x.problemas -join '; ') }
  if (-not $temConversa -and $Fase -eq 2) { Parar 7 'nao ha conversa da fase 1 para continuar' }
} else { $temConversa = $false }

if ($Fase -eq 2) {
  foreach ($n in $doCriterio) { if (-not (Test-Path -LiteralPath (Join-Path $saida $n) -PathType Leaf)) { Parar 6 "a fase 1 nao terminou: falta saida/$n" } }
  try { $criterio = LerTexto (Join-Path $saida 'criterio.json') | ConvertFrom-Json } catch { Parar 6 'saida/criterio.json nao e um JSON valido' }
  $pedidosDoCriterio = @((LerTexto (Join-Path $sessao 'indicadores.json') | ConvertFrom-Json) | ForEach-Object { $_ } | ForEach-Object { $_.id } | Sort-Object)
  $dados = @(@($criterio.indicadores) | ForEach-Object { $_.id } | Sort-Object)
  if (($pedidosDoCriterio -join ',') -ne ($dados -join ',')) { Parar 6 'saida/criterio.json precisa de todos os indicadores, uma vez cada um' }
  foreach ($i in @($criterio.indicadores)) {
    if ($i.regra -notin 'limite', 'sem-base') { Parar 6 "$($i.id): regra precisa ser limite ou sem-base" }
    if (-not "$($i.justificativa)".Trim()) { Parar 6 "$($i.id): falta a justificativa" }
    if ($i.regra -eq 'limite' -and (-not "$($i.formula)".Trim() -or -not @($i.fontes | Where-Object { $_ }).Count)) { Parar 6 "$($i.id): limite precisa de formula e fonte" }
  }
  foreach ($c in 'metodo', 'sem_base', 'confianca', 'suposicoes') { if (-not "$($criterio.$c)".Trim()) { Parar 6 "criterio.json: falta $c" } }
}

$a = Preparar $Projeto ([bool]$Retomar) $id
if (-not $existe) { Gravar $arquivoDaSessao (([pscustomobject]@{ id = $id; criada_em = (Agora); manifesto_sha256 = (Resumo (Join-Path $raiz 'MANIFESTO.json')); claude = $a.versao; modelo = $modelo; esforco = $esforco; variaveis_fixadas = $fixacao } | ConvertTo-Json) + "`n") }

if ($Fase -eq 2) {
  # O criterio e registrado antes de qualquer dado entrar na pasta da sessao.
  $itens = @($doCriterio | ForEach-Object { $c = Join-Path $saida $_; Copy-Item -LiteralPath $c -Destination (Join-Path $registro $_); [pscustomobject]@{ nome = $_; sha256 = (Resumo $c) } })
  Gravar $marcaDoCriterio (([pscustomobject]@{ sessao = $id; registrado_em = (Agora); arquivos = $itens } | ConvertTo-Json -Depth 4) + "`n")
  Get-ChildItem -LiteralPath $lacre -Force | ForEach-Object { Copy-Item -LiteralPath $_.FullName -Destination $sessao -Recurse -Force }
  foreach ($i in $itens) { Write-Host "criterio registrado: $($i.nome) $($i.sha256)" }
  Anotar 'criterio-registrado' $itens
  $ruins = RegistrarIntegridade 'fase-2-liberada' $false
  if ($ruins.Count) { Parar 3 ($ruins -join '; ') }
}

$vez = FaseAtual
$permitidas = @($saidasDaFase[$vez] | ForEach-Object { "Edit(saida/$_)" })
if ($Fase -eq 1) { $frase = 'Leia TAREFA-1.md inteiro e execute a fase 1.' }
elseif ($Fase -eq 2) { $frase = 'O criterio foi registrado e os dados chegaram. Leia TAREFA-2.md inteiro e execute a fase 2.' }
elseif (Test-Path -LiteralPath (Join-Path $sessao 'erros.md')) { $frase = 'Leia erros.md e corrija os arquivos de saida/, sem mudar o criterio registrado.' }
elseif ($temConversa) { $frase = 'Continue a tarefa de onde parou.' }
else { $frase = "Leia TAREFA-$vez.md inteiro e execute a fase $vez." }
if ($temConversa) { $qual = @('--resume', $id) } else { $qual = @('--session-id', $id) }

Write-Host "conversa $id | fase $vez | modelo $modelo | esforco $esforco"
Write-Host 'Para sair, digite exit, sem barra, e Enter. Nunca peca para encerrar a conversa.'
Anotar 'abertura' ([pscustomobject]@{ sessao = $id; fase = $vez; modo = $qual[0]; modelo = $modelo; esforco = $esforco; variaveis_fixadas = $fixacao; gravacao = $permitidas })
$codigo = -1
try {
  $ErrorActionPreference = 'Continue'
  & claude $frase @qual @travas --allowedTools @permitidas
  $codigo = $LASTEXITCODE
} finally {
  # Roda mesmo se a janela for interrompida.
  $ErrorActionPreference = 'Stop'
  Write-Host ''
  Write-Host 'conferindo depois da sessao'
  [void](ConferirRedirecionamentos)
  $ruins = RegistrarIntegridade 'depois' ([bool]$Retomar)
  $x = ExaminarConversa $id
  Gravar (Join-Path $registro ('conversa-' + (Get-Date -Format 'yyyyMMdd-HHmmss-fff') + '.json')) (($x | ConvertTo-Json -Depth 5) + "`n")
  Anotar 'fechamento' ([pscustomobject]@{ sessao = $id; fase = $vez; codigo_do_claude = $codigo; integridade = $ruins; conversa = $x.problemas; modelo_e_esforco_usados = $x.modelo_e_esforco_usados; desvios_de_configuracao = $x.desvios_de_configuracao; encerrada_pela_sessao = $x.encerrada_pela_sessao; ferramentas = $x.ferramentas; tentativas_fora_da_pasta = $x.tentativas_fora_da_pasta })
}
if ($ruins.Count) { Parar 3 ('a pasta mudou durante a sessao: ' + ($ruins -join '; ')) }
foreach ($u in $x.modelo_e_esforco_usados) { Write-Host "    usado: $($u.uso) | $($u.respostas) resposta(s)" }
if ($x.desvios_de_configuracao.Count) { Parar 9 ('a sessao saiu da configuracao autorizada. Nao retome e avise a Coordenacao: ' + ($x.desvios_de_configuracao -join '; ')) }
if ($x.encerrada_pela_sessao) { Parar 7 'a propria sessao encerrou a conversa (EndConversation). Avise a Coordenacao' }
if ($x.problemas.Count) { Parar 7 ($x.problemas -join '; ') }
if ($codigo -ne 0) { Parar 7 "o Claude Code saiu com o codigo $codigo. Para voltar a conversa $id, use -Retomar" }
foreach ($t in $x.tentativas_fora_da_pasta) { Write-Host "    aviso: a sessao tentou $t" -ForegroundColor Yellow }
Write-Host "sessao fechada e conferida | conversa $id | ferramentas usadas: $($x.ferramentas -join ', ')" -ForegroundColor Green
exit 0
