# Confere e junta a devolucao. Sem todos os entregaveis e todas as evidencias, nao cria o arquivo.
. (Join-Path $PSScriptRoot 'comum.ps1')
$faltas = @()
[void](ConferirRedirecionamentos)
if (-not (Test-Path -LiteralPath $arquivoDaSessao)) { Parar 8 'nao ha conversa registrada: falta registro/sessao.json' }
if ((FaseAtual) -ne 2) { Parar 8 'a fase 2 nao foi aberta: falta registro/criterio-registrado.json' }
$id = (LerTexto $arquivoDaSessao | ConvertFrom-Json).id
$ruins = RegistrarIntegridade 'devolucao' $true
foreach ($r in $ruins) { $faltas += $r }

# Entregaveis.
foreach ($n in $obrigatorios) {
  $c = Join-Path $saida $n
  if (-not (Test-Path -LiteralPath $c -PathType Leaf)) { $faltas += "falta o entregavel saida/$n" }
  elseif (-not (LerTexto $c).Trim()) { $faltas += "o entregavel saida/$n esta vazio" }
}
# Evidencias.
if ((LerTexto $marcaDoCriterio | ConvertFrom-Json).sessao -ne $id) { $faltas += 'o criterio foi registrado por outra conversa' }
$testes = @(Get-ChildItem -LiteralPath $registro -File | Where-Object { $_.Name -match '^isolamento-.*\.json$' } | ForEach-Object { LerTexto $_.FullName | ConvertFrom-Json } | Where-Object { $_.aprovado -and $_.sessao_da_tarefa -eq $id })
if (-not $env:F2RB3_API_DE_TESTE) { $testes = @($testes | Where-Object { $_.valido_para_a_tarefa }) }
if (-not @($testes | Where-Object { $_.fase -eq 1 }).Count) { $faltas += 'falta o teste de isolamento aprovado da abertura' }
foreach ($m in 'antes', 'depois') { if (-not @(Get-ChildItem -LiteralPath $registro -File -Filter "integridade-*-$m.json").Count) { $faltas += "falta o registro de integridade: $m" } }
$eventos = @(); if (Test-Path -LiteralPath $diario) { $eventos = @([System.IO.File]::ReadAllLines($diario, $utf8) | Where-Object { $_ } | ForEach-Object { $_ | ConvertFrom-Json }) }
$aberturas = @($eventos | Where-Object { $_.evento -eq 'abertura' }); $fechamentos = @($eventos | Where-Object { $_.evento -eq 'fechamento' })
if (-not @($aberturas | Where-Object { $_.detalhe.fase -eq 1 }).Count -or -not @($aberturas | Where-Object { $_.detalhe.fase -eq 2 }).Count) { $faltas += 'o diario nao mostra as duas fases abertas' }
if ($aberturas.Count -ne $fechamentos.Count) { $faltas += "o diario tem $($aberturas.Count) aberturas e $($fechamentos.Count) fechamentos" }
if ($aberturas.Count -gt $testes.Count) { $faltas += 'ha abertura sem teste de isolamento aprovado' }
if (@($aberturas | Where-Object { $_.detalhe.sessao -ne $id }).Count) { $faltas += 'o diario tem abertura de outra conversa' }
$x = ExaminarConversa $id
foreach ($p in $x.problemas) { $faltas += $p }
foreach ($p in $x.desvios_de_configuracao) { $faltas += $p }
if (-not $x.modelo_e_esforco_usados.Count) { $faltas += 'a conversa nao registra o modelo e o esforco usados' }
if ($x.encerrada_pela_sessao) { $faltas += 'a propria sessao encerrou a conversa (EndConversation)' }
if ($faltas.Count) { foreach ($f in $faltas) { Write-Host "  - $f" }; Parar 8 "devolucao recusada: $($faltas.Count) pendencia(s)" }

$tmp = Join-Path ([System.IO.Path]::GetTempPath()) ('devolucao-' + [guid]::NewGuid().ToString('N'))
try {
  New-Item -ItemType Directory -Path $tmp, (Join-Path $tmp 'conversa') | Out-Null
  Copy-Item -Recurse -LiteralPath $saida -Destination (Join-Path $tmp 'saida')
  Copy-Item -Recurse -LiteralPath $registro -Destination (Join-Path $tmp 'registro')
  Copy-Item -LiteralPath (Join-Path $raiz 'MANIFESTO.json') -Destination $tmp
  Copy-Item -LiteralPath $x.arquivo -Destination (Join-Path $tmp 'conversa')
  $lista = @(Get-ChildItem -LiteralPath $tmp -Recurse -File -Force | Sort-Object FullName)
  foreach ($f in $lista) { if ($f.Name -match 'credential|login' -or (LerTexto $f.FullName) -match 'sk-ant-[A-Za-z0-9_-]{8}') { Parar 8 "parece haver credencial em $($f.Name): nada foi criado" } }
  $itens = @($lista | ForEach-Object { [pscustomobject]@{ caminho = $_.FullName.Substring($tmp.Length + 1).Replace('\', '/'); bytes = $_.Length; sha256 = (Resumo $_.FullName) } })
  Gravar (Join-Path $tmp 'DEVOLUCAO.json') (([pscustomobject]@{ sessao = $id; quando = (Agora); manifesto_sha256 = (Resumo (Join-Path $raiz 'MANIFESTO.json')); aberturas = $aberturas.Count; modelo_autorizado = $modelo; esforco_autorizado = $esforco; modelo_e_esforco_usados = $x.modelo_e_esforco_usados; ferramentas = $x.ferramentas; tentativas_fora_da_pasta = $x.tentativas_fora_da_pasta; arquivos = $itens } | ConvertTo-Json -Depth 5) + "`n")
  $zip = Join-Path $raiz "F2-RB-3-devolucao-$id.zip"
  Compress-Archive -Path (Join-Path $tmp '*') -DestinationPath $zip -Force
  # O que foi gravado no ZIP e mesmo o que foi conferido?
  $volta = Join-Path $tmp 'volta'
  Expand-Archive -LiteralPath $zip -DestinationPath $volta
  foreach ($i in $itens) { $c = Join-Path $volta $i.caminho; if (-not (Test-Path -LiteralPath $c) -or (Resumo $c) -ne $i.sha256) { Remove-Item -LiteralPath $zip; Parar 8 "o ZIP saiu errado: $($i.caminho)" } }
} finally { if (Test-Path -LiteralPath $tmp) { Remove-Item -LiteralPath $tmp -Recurse -Force } }
Anotar 'devolucao' ([pscustomobject]@{ arquivo = (Split-Path -Leaf $zip); sha256 = (Resumo $zip) })
Write-Host "Pronto: $zip" -ForegroundColor Green
Write-Host "SHA-256: $(Resumo $zip)"
exit 0
