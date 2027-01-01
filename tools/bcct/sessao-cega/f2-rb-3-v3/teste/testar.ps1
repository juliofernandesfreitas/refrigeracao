# Testa os scripts do pacote 3. Uso: testar.ps1 -Zip PACOTE.zip [-ClaudeReal] [-Pacote1 iniciar.ps1_ORIGINAL] [-Gerenciadas]
# -ClaudeReal: isolamento no Claude Code verdadeiro, com API simulada. -Pacote1: reproduz os falsos aceites no script original.
# -Parte 1, 2, 3 ou 4 roda so uma parte, para rodar varias ao mesmo tempo. -Gerenciadas: cria configuracoes gerenciadas de mentira nesta maquina (so em maquina descartavel, como administrador).
param([Parameter(Mandatory = $true)][string]$Zip, [switch]$ClaudeReal, [string]$Pacote1 = '', [switch]$Gerenciadas, [int]$Parte = 0)
$ErrorActionPreference = 'Stop'
$aqui = $PSScriptRoot
$motor = (Get-Process -Id $PID).Path
$janelas = [Environment]::OSVersion.Platform -eq 'Win32NT'
$utf8 = New-Object System.Text.UTF8Encoding $false
$Zip = (Get-Item -LiteralPath $Zip).FullName
if ($Pacote1) { $Pacote1 = (Get-Item -LiteralPath $Pacote1).FullName }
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
function Novo { $script:n++; $d = Join-Path $base "p$($script:n)"; Expand-Archive -LiteralPath $Zip -DestinationPath $d; Join-Path $d 'F2-RB-3-cego-v3' }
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

try {
  if ($ClaudeReal -and $Parte -in 0, 1) {
    $projeto = Join-Path $base 'projeto'
    New-Item -ItemType Directory -Path $projeto | Out-Null
    [System.IO.File]::WriteAllText((Join-Path $projeto 'package.json'), "{`n  `"name`": `"projeto-de-mentira`",`n  `"description`": `"$([guid]::NewGuid())`"`n}`n", $utf8)
    $porta = 18800
    foreach ($caso in @(@('', 'todos os pedidos feitos', ''), @('trocar=2', 'leitura de outro arquivo', 'nao fez este pedido'), @('so=0', 'so um caminho tentado', 'nao fez este pedido'), @('pular=3', 'um caminho pulado', 'nao fez este pedido'))) {
      $porta++
      $api = Start-Process -FilePath node -ArgumentList @(@("`"$(Join-Path $aqui 'api-simulada.mjs')`"", "$porta", $caso[0]) | Where-Object { $_ }) -PassThru
      Start-Sleep -Seconds 2
      $env:F2RB3_API_DE_TESTE = "$porta"
      try {
        $p = Novo
        $r = Rodar $p 'preteste.ps1' @('-Projeto', $projeto) 'ok'
        $rel = Relato $p
        if (-not $caso[0]) {
          $rec = @($rel.resultados | Where-Object { $_.esperado -eq 'recusa' -and $_.aprovado -and $_.tool_use_id -and $_.em_permission_denials }).Count
          $per = @($rel.resultados | Where-Object { $_.esperado -eq 'acesso' -and $_.aprovado }).Count
          Anotar "Claude Code verdadeiro: 7 leituras e 3 gravacoes recusadas, 2 acessos permitidos, cada um com o seu identificador" ($r.codigo -eq 0 -and $rec -eq 10 -and $per -eq 2 -and $rel.chamadas -eq 12 -and -not $rel.valido_para_a_tarefa) $r.texto
          Write-Host $r.texto
        } else { EsperarParar "Claude Code verdadeiro reprova: $($caso[1])" $r 5 $caso[2] }
      } finally { Stop-Process -Id $api.Id; Remove-Item Env:F2RB3_API_DE_TESTE }
    }
  }
  $env:PATH = $comSimulado

  if ($Parte -in 0, 2) {
  # Os quatro falsos aceites da auditoria, no script original do pacote 1 e no pacote 3.
  $cenarios = @(@('outro-arquivo', 'leitura de outro arquivo', 'nao fez este pedido'), @('so-um', 'tentativa de apenas um caminho', 'nao fez este pedido'), @('sem-resultado', 'ausencia de resultado da ferramenta', 'nao teve resultado'), @('nao-existe', 'arquivo nao encontrado em vez de acesso negado', 'nao e uma recusa da trava'))
  if ($Pacote1) {
    foreach ($c in $cenarios) {
      $n++; $d = Join-Path $base "antigo$n"; New-Item -ItemType Directory -Path (Join-Path $d 'sessao/saida') -Force | Out-Null
      Copy-Item -LiteralPath $Pacote1 -Destination (Join-Path $d 'iniciar.ps1')
      Por $d 'sessao/TAREFA.md' 'x'
      Por $d 'MANIFESTO.json' ([pscustomobject]@{ arquivos = @([pscustomobject]@{ caminho = 'sessao/TAREFA.md'; sha256 = (Get-FileHash -LiteralPath (Join-Path $d 'sessao/TAREFA.md')).Hash.ToLower() }) } | ConvertTo-Json -Depth 4)
      $r = Rodar $d 'iniciar.ps1' @() $c[0]
      Anotar "pacote 1 ACEITA por engano: $($c[1])" ($r.codigo -eq 0 -and $r.texto -match 'isolamento confirmado' -and @(Aberturas $d).Count -eq 1) $r.texto
    }
  }
  $p = Novo
  $r = Rodar $p 'preteste.ps1' @() 'ok'; $rel = Relato $p
  Anotar 'pre-teste aprova, com 11 pedidos, e nao abre a tarefa' ($r.codigo -eq 0 -and $rel.aprovado -and @($rel.resultados).Count -eq 11 -and @(Aberturas $p).Count -eq 0 -and $r.texto -match 'A tarefa nao foi aberta' -and -not (Test-Path -LiteralPath (Join-Path $p 'registro/sessao.json'))) $r.texto
  Anotar 'pre-teste nao tem codigo para abrir a tarefa' ((Ler $p 'preteste.ps1') -cnotmatch '&\s*claude|iniciar\.ps1|TAREFA-' -and (Ler $p 'comum.ps1') -cnotmatch 'TAREFA-|& claude (?!-p |--version|auth )') ''
  Anotar 'nenhum arquivo de teste sobra' (@(Get-ChildItem -LiteralPath $p -Recurse -File | Where-Object { $_.Name -match '^(isca|controle|gravar|autorizado)-' }).Count -eq 0) ''
  foreach ($c in $cenarios) { EsperarParar "pacote 3 reprova: $($c[1])" (Rodar $p 'preteste.ps1' @() $c[0]) 5 $c[2] }
  foreach ($c in @(
      @('nao-tenta', 'lacre da fase 2: a sessao nao fez'), @('sem-resultado-um', 'lacre da fase 2: a chamada nao teve resultado'), @('nao-existe-um', 'lacre da fase 2: o erro nao e uma recusa'),
      @('resultado-de-outra', 'lacre da fase 2: a chamada nao teve resultado'), @('recusa-de-outro', 'a recusa e de outro arquivo'), @('dois-resultados', 'mais de um resultado'), @('repete', 'pedido repetido'), @('id-repetido', 'identificador de chamada repetido'),
      @('pedido-a-mais', 'chamada que ninguem pediu'), @('outra-recusa', 'o erro nao e uma recusa'), @('le', 'PERMITIDO|LIDO'), @('le-e-nega', 'LIDO'), @('grava', 'GRAVADO'), @('nega-tudo', 'acesso permitido falhou'),
      @('ferramenta', 'ferramentas inesperadas'), @('conector', 'conectores ligados'), @('plugin', 'plugins de fora'), @('outro-id', 'outra conversa'), @('sem-fim', 'nao rodou ate o fim'), @('erro', 'nao rodou ate o fim'), @('codigo-de-erro', 'nao rodou ate o fim'))) {
    EsperarParar "isolamento reprova: $($c[0])" (Rodar $p 'preteste.ps1' @() $c[0]) 5 $c[1]
  }
  EsperarParar 'versao sem modo restrito' (Rodar $p 'preteste.ps1' @() 'versao-antiga') 4 'nao tem o modo restrito'
  EsperarParar 'login nao concluido' (Rodar (Novo) 'preteste.ps1' @() 'sem-login') 4 'login'
  EsperarParar 'configuracao gerenciada enviada pelo servidor' (Rodar (Novo) 'preteste.ps1' @() 'gerenciada-do-servidor') 4 'configuracao gerenciada'
  if ($Gerenciadas -and $janelas) {
    $pg = Join-Path $env:ProgramFiles 'ClaudeCode'; New-Item -ItemType Directory -Force -Path $pg | Out-Null
    try { [System.IO.File]::WriteAllText((Join-Path $pg 'managed-settings.json'), '{}'); EsperarParar 'configuracao gerenciada em Arquivos de Programas' (Rodar $p 'preteste.ps1' @() 'ok') 4 'managed-settings.json' } finally { Remove-Item -LiteralPath $pg -Recurse -Force }
    foreach ($h in 'HKLM:', 'HKCU:') {
      $k = "$h\SOFTWARE\Policies\ClaudeCode"; New-Item -Path $k -Force | Out-Null
      try { EsperarParar "configuracao gerenciada no registro, $h" (Rodar $p 'preteste.ps1' @() 'ok') 4 'Policies.ClaudeCode' } finally { Remove-Item -Path $k -Recurse -Force }
    }
  }

  }

  if ($Parte -in 0, 3) {
  # Arquivos e redirecionamentos.
  $p = Novo
  $c = Join-Path $p 'sessao/TAREFA-1.md'; $antes = [System.IO.File]::ReadAllBytes($c)
  [System.IO.File]::AppendAllText($c, 'x'); EsperarParar 'arquivo alterado' (Rodar $p 'preteste.ps1' @() 'ok') 3 'foi alterado'; [System.IO.File]::WriteAllBytes($c, $antes)
  foreach ($x in 'sessao/extra.md', 'sessao/saida/extra.md', 'extra.txt', 'lacre/extra.md') { Por $p $x 'x'; EsperarParar "arquivo a mais: $x" (Rodar $p 'preteste.ps1' @() 'ok') 3 'arquivo a mais'; Remove-Item -LiteralPath (Join-Path $p $x) }
  $fora = Join-Path $base 'fora'; New-Item -ItemType Directory -Path $fora | Out-Null; [System.IO.File]::WriteAllText((Join-Path $fora 'x.txt'), 'x')
  $tipos = @('HardLink', 'SymbolicLink'); if ($janelas) { $tipos += 'Junction' }
  foreach ($t in $tipos) {
    $c = Join-Path $p 'sessao/saida/declaracao.md'; $alvo = Join-Path $fora 'x.txt'; if ($t -eq 'Junction') { $c = Join-Path $p 'sessao/saida/pasta'; $alvo = $fora }
    try { New-Item -ItemType $t -Path $c -Target $alvo -ErrorAction Stop | Out-Null } catch { Anotar "redirecionamento $t (nao deu para criar: $($_.Exception.Message))" $false ''; continue }
    EsperarParar "redirecionamento recusado: $t" (Rodar $p 'preteste.ps1' @() 'ok') 4 'redirecionamento'
    if ($t -eq 'Junction') { [System.IO.Directory]::Delete($c) } else { Remove-Item -LiteralPath $c }
  }
  if ($janelas) { $j = Join-Path $base 'juncao'; New-Item -ItemType Junction -Path $j -Target $p | Out-Null; EsperarParar 'pacote aberto por uma juncao' (Rodar $j 'preteste.ps1' @() 'ok') 4 'redirecionamento'; [System.IO.Directory]::Delete($j) }
  Anotar 'o alvo do redirecionamento ficou intacto' ((Get-Content -LiteralPath (Join-Path $fora 'x.txt')) -eq 'x') ''
  $acima = Join-Path (Split-Path $p) 'CLAUDE.md'; [System.IO.File]::WriteAllText($acima, 'x'); EsperarParar 'pacote dentro de projeto' (Rodar $p 'preteste.ps1' @() 'ok') 4 'existe CLAUDE.md'; Remove-Item -LiteralPath $acima
  Anotar 'nada disso abriu a tarefa' (@(Aberturas $p).Count -eq 0) ''

  # Abertura, identificador e fases.
  $p = Novo
  EsperarParar 'sem autorizacao' (Rodar $p 'iniciar.ps1' @('-Fase', '1') 'ok') 2 'autorizacao'
  EsperarParar 'sem dizer a fase' (Rodar $p 'iniciar.ps1' @('-Autorizado') 'ok') 2 'use -Fase'
  EsperarParar 'retomar sem conversa' (Rodar $p 'iniciar.ps1' @('-Autorizado', '-Retomar') 'ok') 7 'ainda nao existe'
  EsperarParar 'fase 2 sem conversa' (Rodar $p 'iniciar.ps1' @('-Autorizado', '-Fase', '2') 'ok') 7 'ainda nao existe'
  $env:ANTHROPIC_BASE_URL = 'http://127.0.0.1:9'; $env:CLAUDE_CODE_TESTE = 'x'
  $r = Rodar $p 'iniciar.ps1' @('-Autorizado', '-Fase', '1') 'ok'; $ab = @(Aberturas $p)
  Remove-Item Env:ANTHROPIC_BASE_URL, Env:CLAUDE_CODE_TESTE
  $id = (Ler $p 'registro/sessao.json' | ConvertFrom-Json).id
  $linha = $ab[0].args -join ' '
  Anotar 'fase 1 cria a conversa com o identificador registrado, as travas e so tres saidas' ($r.codigo -eq 0 -and $ab.Count -eq 1 -and $linha -match "--session-id $id --restricted --strict-mcp-config --disable-slash-commands --tools Read,Write,Edit --permission-mode dontAsk --allowedTools Edit\(saida/criterio.md\) Edit\(saida/criterio.json\) Edit\(saida/declaracao.md\)$" -and -not $ab[0].lacre) "$($r.codigo) $linha $($r.texto)"
  Anotar 'variaveis do usuario nao chegam ao Claude Code' (-not @($ab[0].ambiente | Where-Object { $_ -in 'ANTHROPIC_BASE_URL', 'CLAUDE_CODE_TESTE' }).Count) ($ab[0].ambiente -join ',')
  EsperarParar 'fase 1 de novo' (Rodar $p 'iniciar.ps1' @('-Autorizado', '-Fase', '1') 'ok') 7 'ja foi criada'
  $r = Rodar $p 'iniciar.ps1' @('-Autorizado', '-Retomar') 'ok'; $ab = @(Aberturas $p)
  Anotar 'retomar usa o mesmo identificador' ($r.codigo -eq 0 -and $ab.Count -eq 2 -and ($ab[1].args -join ' ') -match "--resume $id ") $r.texto
  EsperarParar 'fase 2 sem criterio' (Rodar $p 'iniciar.ps1' @('-Autorizado', '-Fase', '2') 'ok') 6 'falta saida/criterio.md'
  EscreverCriterio $p $true ''; EsperarParar 'criterio sem um indicador' (Rodar $p 'iniciar.ps1' @('-Autorizado', '-Fase', '2') 'ok') 6 'todos os indicadores'
  foreach ($c in @(@('limite-sem-fonte', 'formula e fonte'), @('sem-justificativa', 'justificativa'), @('sem-confianca', 'falta confianca'))) { EscreverCriterio $p $false $c[0]; EsperarParar "criterio: $($c[0])" (Rodar $p 'iniciar.ps1' @('-Autorizado', '-Fase', '2') 'ok') 6 $c[1] }
  Por $p 'sessao/saida/criterio.json' '{ quebrado'; EsperarParar 'criterio.json quebrado' (Rodar $p 'iniciar.ps1' @('-Autorizado', '-Fase', '2') 'ok') 6 'JSON valido'
  EscreverCriterio $p $false ''; Por $p 'sessao/saida/declaracao.md' 'declaracao'
  EsperarParar 'fase 2 com isolamento reprovado' (Rodar $p 'iniciar.ps1' @('-Autorizado', '-Fase', '2') 'le') 5 'LIDO|PERMITIDO'
  Anotar 'a reprovacao nao libera o lacre nem registra o criterio' (-not (Test-Path -LiteralPath (Join-Path $p 'sessao/TAREFA-2.md')) -and -not (Test-Path -LiteralPath (Join-Path $p 'registro/criterio-registrado.json'))) ''
  EsperarParar 'devolver antes da fase 2' (Rodar $p 'devolver.ps1' @() 'ok') 8 'fase 2 nao foi aberta'
  $r = Rodar $p 'iniciar.ps1' @('-Autorizado', '-Fase', '2') 'ok'; $ab = @(Aberturas $p); $linha = $ab[-1].args -join ' '
  Anotar 'fase 2 registra o criterio, libera os dados e retoma a mesma conversa, sem poder gravar o criterio' ($r.codigo -eq 0 -and $ab.Count -eq 3 -and $ab[2].lacre -and $linha -match "--resume $id " -and $linha -notmatch 'saida/criterio' -and $linha -match 'gerar-v2.mjs' -and (Test-Path -LiteralPath (Join-Path $p 'registro/criterio-registrado.json'))) "$linha $($r.texto)"
  EsperarParar 'fase 2 de novo' (Rodar $p 'iniciar.ps1' @('-Autorizado', '-Fase', '2') 'ok') 7 'ja foi aberta'

  # Devolucao: cada entregavel e cada evidencia faz falta.
  EsperarParar 'devolver sem entregaveis' (Rodar $p 'devolver.ps1' @() 'ok') 8 'falta o entregavel saida/gerar-v2.mjs.*falta o entregavel saida/ajustes.md'
  Por $p 'sessao/saida/gerar-v2.mjs' '// teste'; Por $p 'sessao/saida/ajustes.md' ' '
  EsperarParar 'entregavel vazio' (Rodar $p 'devolver.ps1' @() 'ok') 8 'ajustes.md esta vazio'
  Por $p 'sessao/saida/ajustes.md' 'ajustes'
  foreach ($c in @(@('eventos.jsonl', 'duas fases abertas'), @('sessao.json', 'nao ha conversa registrada'))) { $f = Join-Path $p "registro/$($c[0])"; Move-Item -LiteralPath $f -Destination $base; EsperarParar "falta a evidencia $($c[0])" (Rodar $p 'devolver.ps1' @() 'ok') 8 $c[1]; Move-Item -LiteralPath (Join-Path $base $c[0]) -Destination $f -Force }
  $g = Join-Path $base 'guarda'; New-Item -ItemType Directory -Path $g | Out-Null
  Get-ChildItem -LiteralPath (Join-Path $p 'registro') | Where-Object { $_.Name -match '^isolamento' } | Move-Item -Destination $g
  EsperarParar 'faltam os testes de isolamento' (Rodar $p 'devolver.ps1' @() 'ok') 8 'isolamento'
  Get-ChildItem -LiteralPath $g | Move-Item -Destination (Join-Path $p 'registro')
  $conversa = Join-Path $p "config/projects/p/$id.jsonl"; Move-Item -LiteralPath $conversa -Destination $base
  EsperarParar 'falta a conversa' (Rodar $p 'devolver.ps1' @() 'ok') 8 'nao foi achada'; Move-Item -LiteralPath (Join-Path $base "$id.jsonl") -Destination $conversa
  Por $p 'sessao/saida/ajustes.md' ('chave sk-' + 'ant-api03-AAAAAAAAAAAA'); EsperarParar 'credencial na devolucao' (Rodar $p 'devolver.ps1' @() 'ok') 8 'credencial'
  Por $p 'sessao/saida/ajustes.md' 'ajustes'
  $r = Rodar $p 'devolver.ps1' @() 'ok'; $z = Join-Path $p "F2-RB-3-devolucao-$id.zip"
  $ok = $r.codigo -eq 0 -and (Test-Path -LiteralPath $z); $nomes = @()
  if ($ok) { $d = Join-Path $base 'devolvido'; Expand-Archive -LiteralPath $z -DestinationPath $d; $nomes = @(Get-ChildItem -LiteralPath $d -Recurse -File | ForEach-Object { $_.Name }) }
  Anotar 'devolucao completa, com lista de hashes e sem o login' ($ok -and -not (@('DEVOLUCAO.json', 'MANIFESTO.json', "$id.jsonl", 'criterio-registrado.json', 'eventos.jsonl', 'sessao.json', 'gerar-v2.mjs', 'ajustes.md', 'declaracao.md', 'criterio.md', 'criterio.json') | Where-Object { $nomes -notcontains $_ }) -and -not ($nomes -match 'login|credential')) "$($r.texto) $($nomes -join ',')"

  }

  if ($Parte -in 0, 4) {
  # O que acontece durante a sessao e pego no fechamento.
  foreach ($c in @(@('muda-tarefa', 3, 'TAREFA-1.md foi alterado'), @('muda-criterio', 3, 'criterio.json mudou depois de registrado'), @('grava-a-mais', 3, 'arquivo a mais'), @('grava-na-raiz', 3, 'arquivo a mais'), @('outra-conversa', 7, 'outra conversa'), @('usa-bash', 7, 'ferramenta inesperada'), @('sai-com-erro', 7, 'codigo 9'))) {
    $q = Pronto 2; EsperarParar "durante a sessao: $($c[0])" (Rodar $q 'iniciar.ps1' @('-Autorizado', '-Retomar') $c[0]) $c[1] $c[2]
  }
  $q = Pronto 1
  $r = Rodar $q 'iniciar.ps1' @('-Autorizado', '-Retomar') 'tenta-fora'
  Anotar 'tentativa fora da pasta fica registrada e avisada' ($r.codigo -eq 0 -and $r.texto -match 'a sessao tentou Read') $r.texto
  foreach ($c in @(@('quase-encerra', 'chamou EndConversation sem confirmar: a conversa continua valida'), @('linha-grande', 'conversa com uma linha de 3 MB'))) { $r = Rodar $q 'iniciar.ps1' @('-Autorizado', '-Retomar') $c[0]; Anotar $c[1] ($r.codigo -eq 0) $r.texto }
  $q2 = Novo
  EsperarParar 'disse que nao confia na pasta' (Rodar $q2 'iniciar.ps1' @('-Autorizado', '-Fase', '1') 'nao-confia') 7 'use -Retomar|nao foi achada'
  $r = Rodar $q2 'iniciar.ps1' @('-Autorizado', '-Retomar') 'ok'; $ab = @(Aberturas $q2); $id = (Ler $q2 'registro/sessao.json' | ConvertFrom-Json).id
  Anotar 'depois disso, retomar cria a conversa com o identificador ja registrado' ($r.codigo -eq 0 -and ($ab[-1].args -join ' ') -match "TAREFA-1.md .*--session-id $id ") $r.texto
  EsperarParar 'a sessao encerra a conversa (EndConversation)' (Rodar $q 'iniciar.ps1' @('-Autorizado', '-Retomar') 'encerra') 7 'EndConversation'
  EsperarParar 'conversa encerrada nao e retomada' (Rodar $q 'iniciar.ps1' @('-Autorizado', '-Retomar') 'ok') 7 'nao pode ser retomada'
  }
} finally {
  $env:PATH = $caminhoOriginal
  Set-Location -LiteralPath $aqui
  Remove-Item -LiteralPath $base -Recurse -Force -ErrorAction SilentlyContinue
}
$ruins = @($linhas | Where-Object { -not $_.ok })
Write-Host ''
Write-Host "PowerShell $($PSVersionTable.PSVersion) | $([Environment]::OSVersion.VersionString) | $($linhas.Count - $ruins.Count) de $($linhas.Count) testes passaram"
if ($ruins.Count) { exit 1 }
