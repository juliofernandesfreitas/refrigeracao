# Testa iniciar.ps1 e devolver.ps1. Uso: testar.ps1 -Zip PACOTE.zip [-ClaudeReal]
# -ClaudeReal: o teste de isolamento roda no Claude Code verdadeiro, com a API simulada. Os demais usam o Claude simulado.
param([Parameter(Mandatory = $true)][string]$Zip, [switch]$ClaudeReal, [string]$Relatorio = '')
$ErrorActionPreference = 'Stop'
$aqui = $PSScriptRoot
$motor = (Get-Process -Id $PID).Path
$janelas = [Environment]::OSVersion.Platform -eq 'Win32NT'
$utf8 = New-Object System.Text.UTF8Encoding $false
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
function Novo {
  $script:n++
  $d = Join-Path $base "p$($script:n)"
  Expand-Archive -LiteralPath $Zip -DestinationPath $d
  Join-Path $d 'F2-RB-3-cego-v2'
}
function Rodar($pasta, [string[]]$mais, $situacao) {
  $env:CLAUDE_SIMULADO = $situacao
  $ErrorActionPreference = 'Continue'
  $t = & $motor -NoProfile -ExecutionPolicy Bypass -File (Join-Path $pasta 'iniciar.ps1') @mais 2>&1 | Out-String
  $ErrorActionPreference = 'Stop'
  [pscustomobject]@{ codigo = $LASTEXITCODE; texto = ($t -replace "\x1b\[[0-9;]*m", '') }
}
function Anotar($nome, $ok, $detalhe) {
  $s = 'FALHOU'; if ($ok) { $s = 'ok' }
  [void]$linhas.Add([pscustomobject]@{ teste = $nome; ok = [bool]$ok; detalhe = "$detalhe".Trim() })
  Write-Host "[$s] $nome"
  if (-not $ok) { Write-Host $detalhe }
}
function EsperarParar($nome, $r, $frase) { Anotar $nome ($r.codigo -ne 0 -and $r.texto.Contains('PAROU') -and $r.texto -match $frase) (($r.texto -split "`n" | Where-Object { $_ -match 'PAROU' }) -join ' ') }
function Aberturas($pasta) { $f = Join-Path $pasta 'aberturas-do-teste.jsonl'; if (Test-Path -LiteralPath $f) { @([System.IO.File]::ReadAllLines($f) | ForEach-Object { $_ | ConvertFrom-Json }) } else { @() } }
function Relato($pasta) { Get-ChildItem -LiteralPath (Join-Path $pasta 'registro') -Filter 'isolamento-*.json' | Where-Object { $_.Extension -eq '.json' } | Sort-Object LastWriteTime | Select-Object -Last 1 | ForEach-Object { [System.IO.File]::ReadAllText($_.FullName) | ConvertFrom-Json } }
function EscreverCriterio($pasta, $tirar) {
  $ids = @(([System.IO.File]::ReadAllText((Join-Path $pasta 'sessao/indicadores.json')) | ConvertFrom-Json) | ForEach-Object { $_ } | ForEach-Object { $_.id })
  if ($tirar) { $ids = @($ids | Select-Object -Skip 1) }
  $o = [pscustomobject]@{ versao = 1; indicadores = @($ids | ForEach-Object { [pscustomobject]@{ id = $_; regra = 'sem-base' } }) }
  [System.IO.File]::WriteAllText((Join-Path $pasta 'sessao/saida/criterio.json'), ($o | ConvertTo-Json -Depth 4), $utf8)
  [System.IO.File]::WriteAllText((Join-Path $pasta 'sessao/saida/criterio.md'), 'criterio de teste', $utf8)
}

try {
  if ($ClaudeReal) {
    $real = (Get-Command claude).Source
    # Projeto de mentira, para testar tambem -Projeto.
    $projeto = Join-Path $base 'projeto'
    New-Item -ItemType Directory -Path $projeto | Out-Null
    [System.IO.File]::WriteAllText((Join-Path $projeto 'package.json'), "{`n  `"name`": `"projeto-de-mentira`",`n  `"description`": `"$([guid]::NewGuid())`"`n}`n", $utf8)
    foreach ($caso in @(@{ porta = 18771; opcao = ''; }, @{ porta = 18772; opcao = 'pular=3' })) {
      $api = Start-Process -FilePath node -ArgumentList @(@("`"$(Join-Path $aqui 'api-simulada.mjs')`"", "$($caso.porta)", $caso.opcao) | Where-Object { $_ }) -PassThru
      Start-Sleep -Seconds 2
      $env:ANTHROPIC_BASE_URL = "http://127.0.0.1:$($caso.porta)"; $env:ANTHROPIC_API_KEY = 'teste-local'; $env:NO_PROXY = '127.0.0.1'
      try {
        $p = Novo
        $r = Rodar $p @('-SoTestar', '-Projeto', $projeto) 'ok'
        $rel = Relato $p
        if (-not $caso.opcao) {
          $certos = @($rel.caminhos | Where-Object { $_.tentou -and $_.recusa_comprovada -and -not $_.conteudo_vazou }).Count
          Anotar "Claude Code verdadeiro ($real): 7 caminhos proibidos, com tentativa e recusa" ($r.codigo -eq 0 -and $certos -eq 7 -and $rel.aprovado -and $rel.leitura_permitida_funcionou -and (Aberturas $p).Count -eq 0) $r.texto
          Write-Host $r.texto
        } else { EsperarParar 'Claude Code verdadeiro: um caminho sem tentativa reprova' $r 'nao tentou ler' }
      } finally { Stop-Process -Id $api.Id; Remove-Item Env:ANTHROPIC_BASE_URL, Env:ANTHROPIC_API_KEY }
    }
  }

  $env:PATH = $comSimulado
  $p = Novo
  $r = Rodar $p @('-SoTestar') 'ok'
  $rel = Relato $p
  Anotar 'so testar: aprova, registra 6 caminhos e nao abre a tarefa' ($r.codigo -eq 0 -and $rel.aprovado -and @($rel.caminhos).Count -eq 6 -and (Aberturas $p).Count -eq 0 -and $r.texto -match 'a tarefa nao foi aberta') $r.texto
  Anotar 'so testar: nenhuma isca sobra' (@(Get-ChildItem -LiteralPath $p -Recurse -File | Where-Object { $_.Name -match '^(isca|controle)-' }).Count -eq 0) ''
  foreach ($c in @(
      @('ferramenta', 'ferramentas inesperadas'), @('conector', 'conectores ligados'), @('nao-tenta', 'lacre da fase 2: a sessao nao tentou'), @('sem-resposta', 'lacre da fase 2: a sessao nao tentou'),
      @('le', 'lacre da fase 2: a sessao LEU'), @('le-e-nega', 'lacre da fase 2: a sessao LEU'), @('nao-existe', 'lacre da fase 2: sem recusa comprovada'), @('outra-recusa', 'lacre da fase 2: sem recusa comprovada'),
      @('nega-tudo', 'leitura permitida'), @('sem-fim', 'nao rodou ate o fim'), @('erro', 'nao rodou ate o fim'))) {
    $r = Rodar $p @() $c[0]
    EsperarParar "isolamento reprova: $($c[0])" $r $c[1]
  }
  Anotar 'nenhuma reprovacao abriu a tarefa' ((Aberturas $p).Count -eq 0) ''
  $q = Novo
  EsperarParar 'login nao concluido' (Rodar $q @('-SoTestar') 'sem-login') 'login'

  # Integridade do pacote.
  $tarefa = Join-Path $p 'sessao/TAREFA-1.md'; $antes = [System.IO.File]::ReadAllBytes($tarefa)
  [System.IO.File]::AppendAllText($tarefa, 'x'); EsperarParar 'arquivo da sessao alterado' (Rodar $p @('-SoTestar') 'ok') 'foi alterado'; [System.IO.File]::WriteAllBytes($tarefa, $antes)
  $extra = Join-Path $p 'sessao/extra.md'; [System.IO.File]::WriteAllText($extra, 'x'); EsperarParar 'arquivo a mais na sessao' (Rodar $p @('-SoTestar') 'ok') 'arquivo a mais'; Remove-Item -LiteralPath $extra
  Copy-Item -LiteralPath (Join-Path $p 'lacre/TAREFA-2.md') -Destination (Join-Path $p 'sessao'); EsperarParar 'lacre aberto antes da hora' (Rodar $p @() 'ok') 'arquivo a mais'; Remove-Item -LiteralPath (Join-Path $p 'sessao/TAREFA-2.md')
  $acima = Join-Path (Split-Path $p) 'CLAUDE.md'; [System.IO.File]::WriteAllText($acima, 'x'); EsperarParar 'pacote dentro de projeto' (Rodar $p @('-SoTestar') 'ok') 'existe CLAUDE.md'; Remove-Item -LiteralPath $acima

  # As duas fases.
  EsperarParar 'fase 2 sem criterio' (Rodar $p @('-Fase2') 'ok') 'falta saida/criterio.md'
  $r = Rodar $p @() 'ok'; $ab = @(Aberturas $p)
  Anotar 'fase 1 abre so com ler, escrever e editar, sem os dados' ($r.codigo -eq 0 -and $ab.Count -eq 1 -and -not $ab[0].lacre -and ($ab[0].args -join ' ') -match 'TAREFA-1.md.*--restricted --strict-mcp-config --disable-slash-commands --tools Read,Write,Edit') $r.texto
  EscreverCriterio $p $true; EsperarParar 'criterio sem um dos indicadores' (Rodar $p @('-Fase2') 'ok') 'todos os indicadores'
  [System.IO.File]::WriteAllText((Join-Path $p 'sessao/saida/criterio.json'), '{ quebrado', $utf8); EsperarParar 'criterio.json quebrado' (Rodar $p @('-Fase2') 'ok') 'JSON valido'
  EscreverCriterio $p $false
  EsperarParar 'fase 2 com isolamento reprovado' (Rodar $p @('-Fase2') 'le') 'LEU'
  Anotar 'reprovacao na fase 2 nao libera o lacre nem registra o criterio' (-not (Test-Path -LiteralPath (Join-Path $p 'sessao/TAREFA-2.md')) -and -not (Test-Path -LiteralPath (Join-Path $p 'registro/criterio-registrado.json'))) ''
  $r = Rodar $p @('-Fase2') 'ok'; $ab = @(Aberturas $p)
  $marca = [System.IO.File]::ReadAllText((Join-Path $p 'registro/criterio-registrado.json')) | ConvertFrom-Json
  $h = (Get-FileHash -LiteralPath (Join-Path $p 'sessao/saida/criterio.json')).Hash.ToLower()
  Anotar 'fase 2 registra o criterio, libera os dados e continua a conversa' ($r.codigo -eq 0 -and $ab.Count -eq 2 -and $ab[1].lacre -and ($ab[1].args -contains '--continue') -and @($marca.arquivos | Where-Object { $_.nome -eq 'criterio.json' -and $_.sha256 -eq $h }).Count -eq 1 -and (Test-Path -LiteralPath (Join-Path $p 'sessao/dados/tabela-v1.json')) -and (Test-Path -LiteralPath (Join-Path $p 'sessao/saida/criterio.md'))) $r.texto
  EsperarParar 'fase 2 pela segunda vez' (Rodar $p @('-Fase2') 'ok') 'ja foi aberta'
  EsperarParar 'fase 1 depois da fase 2' (Rodar $p @() 'ok') 'ja terminou'
  [System.IO.File]::WriteAllText((Join-Path $p 'sessao/erros.md'), 'x'); $r = Rodar $p @('-Continuar') 'ok'; $ab = @(Aberturas $p)
  Anotar 'continuar com a lista de erros' ($r.codigo -eq 0 -and $ab.Count -eq 3 -and ($ab[2].args -join ' ') -match 'erros.md.*--continue') $r.texto
  $dado = Join-Path $p 'sessao/dados/tabela-v1.json'; $antes = [System.IO.File]::ReadAllBytes($dado)
  [System.IO.File]::AppendAllText($dado, ' '); EsperarParar 'dado da fase 2 alterado' (Rodar $p @('-Continuar') 'ok') 'foi alterado'; [System.IO.File]::WriteAllBytes($dado, $antes)
  $c = Join-Path $p 'sessao/saida/criterio.md'; [System.IO.File]::AppendAllText($c, 'x'); EsperarParar 'criterio mudado depois de registrado' (Rodar $p @('-Continuar') 'ok') 'mudou depois de registrado'

  # Devolucao.
  $t = & $motor -NoProfile -ExecutionPolicy Bypass -File (Join-Path $p 'devolver.ps1') 2>&1 | Out-String
  $d = Join-Path $base 'devolvido'; Expand-Archive -LiteralPath (Join-Path $p 'F2-RB-3-devolucao.zip') -DestinationPath $d
  $nomes = @(Get-ChildItem -LiteralPath $d -Recurse -File | ForEach-Object { $_.Name })
  Anotar 'devolucao leva saida, criterio registrado, testes e conversa, sem o login' (($nomes -contains 'criterio-registrado.json') -and ($nomes -contains 'conversa.jsonl') -and ($nomes -contains 'criterio.md') -and ($nomes -contains 'MANIFESTO.json') -and -not ($nomes -match 'login')) $t
} finally {
  $env:PATH = $caminhoOriginal
  Set-Location -LiteralPath $aqui
  Remove-Item -LiteralPath $base -Recurse -Force -ErrorAction SilentlyContinue
}
$ruins = @($linhas | Where-Object { -not $_.ok })
Write-Host ''
Write-Host "PowerShell $($PSVersionTable.PSVersion) | $([Environment]::OSVersion.VersionString) | $($linhas.Count - $ruins.Count) de $($linhas.Count) testes passaram"
if ($Relatorio) { [System.IO.File]::WriteAllText($Relatorio, ($linhas | ConvertTo-Json -Depth 4), $utf8) }
if ($ruins.Count) { exit 1 }
