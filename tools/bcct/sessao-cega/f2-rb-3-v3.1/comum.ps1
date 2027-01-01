# Funcoes comuns aos scripts do pacote 3.1. Este arquivo nao abre a tarefa: quem abre e so o iniciar.ps1.
# Codigos de saida: 0 certo | 2 uso errado ou sem autorizacao | 3 arquivos do pacote | 4 ambiente | 5 isolamento
#                   6 criterio | 7 conversa | 8 devolucao | 9 modelo ou esforco
$ErrorActionPreference = 'Stop'
$raiz = $PSScriptRoot
$sessao = Join-Path $raiz 'sessao'
$lacre = Join-Path $raiz 'lacre'
$config = Join-Path $raiz 'config'
$registro = Join-Path $raiz 'registro'
$saida = Join-Path $sessao 'saida'
$arquivoDaSessao = Join-Path $registro 'sessao.json'
$marcaDoCriterio = Join-Path $registro 'criterio-registrado.json'
$diario = Join-Path $registro 'eventos.jsonl'
$janelas = [Environment]::OSVersion.Platform -eq 'Win32NT'
$versaoTestada = '2.1.358'
# 2.1.316: a primeira em que a palavra ultrathink pode ser desligada.
$versaoMinima = [version]'2.1.316'
# Sem isto, o Windows PowerShell 5.1 troca letras acentuadas dos caminhos por "?".
$utf8 = New-Object System.Text.UTF8Encoding $false
$OutputEncoding = $utf8
try { [Console]::OutputEncoding = $utf8 } catch { }

# Unicos arquivos que a sessao pode gravar, em cada fase.
$saidasDaFase = @{
  1 = @('criterio.md', 'criterio.json', 'declaracao.md')
  2 = @('gerar-v2.mjs', 'ajustes.md', 'declaracao.md', 'emenda-do-criterio.md')
}
$doCriterio = @('criterio.md', 'criterio.json')
$obrigatorios = @('criterio.md', 'criterio.json', 'gerar-v2.mjs', 'ajustes.md', 'declaracao.md')
# Autorizados pelo Julio: este modelo, com esforco maximo high.
$modelo = 'claude-opus-5-6'
$esforco = 'high'
# So --effort nao basta: o atalho Shift+Seta ainda muda o nivel. A variavel vence o atalho e qualquer outra escolha.
# As demais desligam ultrathink, ultracode (workflows), modo rapido e as trocas automaticas de modelo.
$fixacao = [ordered]@{
  CLAUDE_CODE_EFFORT_LEVEL = $esforco
  CLAUDE_CODE_DISABLE_ULTRATHINK = '1'
  CLAUDE_CODE_DISABLE_WORKFLOWS = '1'
  CLAUDE_CODE_DISABLE_FAST_MODE = '1'
  CLAUDE_CODE_DISABLE_MODEL_ACCESS_FALLBACK = '1'
  CLAUDE_CODE_DISABLE_REFUSAL_FALLBACK = '1'
}
$travas = @('--model', $modelo, '--effort', $esforco, '--restricted', '--strict-mcp-config', '--disable-slash-commands', '--tools', 'Read,Write,Edit', '--permission-mode', 'dontAsk')
$provaDeLeitura = '(?s)outside .*--restricted confines the file tools'
$provaDeGravacao = "(?s)(outside .*--restricted confines the file tools|Permission to use (Write|Edit) has been denied)"

function Gravar($c, $t) { [System.IO.File]::WriteAllText($c, $t, $utf8) }
function LerTexto($c) { [System.IO.File]::ReadAllText($c, $utf8) }
function Resumo($c) { (Get-FileHash -LiteralPath $c -Algorithm SHA256).Hash.ToLower() }
function Agora { (Get-Date).ToString('o') }
function Anotar($evento, $detalhe) {
  if (-not (Test-Path -LiteralPath $registro)) { New-Item -ItemType Directory -Path $registro | Out-Null }
  $l = [pscustomobject]@{ quando = (Agora); evento = $evento; detalhe = $detalhe } | ConvertTo-Json -Compress -Depth 6
  [System.IO.File]::AppendAllText($diario, $l + "`n", $utf8)
}
function Parar([int]$codigo, $m) {
  try { Anotar 'parou' ([pscustomobject]@{ codigo = $codigo; motivo = "$m" }) } catch { }
  Write-Host "PAROU ($codigo): $m" -ForegroundColor Red
  exit $codigo
}
function Relativo($completo) { $completo.Substring($raiz.Length + 1).Replace('\', '/') }
function FaseAtual { if (Test-Path -LiteralPath $marcaDoCriterio) { 2 } else { 1 } }

# ---------------------------------------------------------------- redirecionamentos e arquivos

function ConferirRedirecionamentos {
  if ($raiz.StartsWith('\\')) { Parar 4 'o pacote esta numa pasta de rede. Use um disco local' }
  if ($janelas) {
    $tipo = (New-Object System.IO.DriveInfo ([System.IO.Path]::GetPathRoot($raiz))).DriveType
    if ($tipo -ne 'Fixed') { Parar 4 "o pacote esta num disco do tipo $tipo. Use um disco local fixo" }
  }
  $itens = @()
  $p = Get-Item -LiteralPath $raiz -Force
  while ($p) { $itens += $p; $p = $p.Parent }
  # config/ e do Claude Code, fora do alcance da sessao: confere-se a pasta, e nao o que ele guarda nela.
  foreach ($d in @(Get-ChildItem -LiteralPath $raiz -Force)) {
    $itens += $d
    if ($d.PSIsContainer -and $d.Name -ne 'config') {
      if ($d.Attributes -band [System.IO.FileAttributes]::ReparsePoint) { continue }
      $itens += @(Get-ChildItem -LiteralPath $d.FullName -Recurse -Force)
    }
  }
  foreach ($i in $itens) {
    if (($i.Attributes -band [System.IO.FileAttributes]::ReparsePoint) -or $i.LinkType) {
      Parar 4 "redirecionamento do sistema de arquivos em $($i.FullName) ($($i.LinkType)). Atalho simbolico, juncao, vinculo fisico e pasta de nuvem nao servem"
    }
  }
  $itens.Count
}

# Devolve a lista de problemas. Nada e corrigido nem apagado.
function Integridade($permitirErros) {
  $ruins = @()
  $manifesto = LerTexto (Join-Path $raiz 'MANIFESTO.json') | ConvertFrom-Json
  $previstos = @{}
  foreach ($a in $manifesto.arquivos) {
    $previstos[$a.caminho] = $a.sha256
    $c = Join-Path $raiz $a.caminho
    if (-not (Test-Path -LiteralPath $c -PathType Leaf)) { $ruins += "falta $($a.caminho)" }
    elseif ((Resumo $c) -ne $a.sha256) { $ruins += "$($a.caminho) foi alterado" }
  }
  $fase = FaseAtual
  $gravaveis = @($saidasDaFase[1]); if ($fase -eq 2) { $gravaveis += $saidasDaFase[2] }
  foreach ($f in @(Get-ChildItem -LiteralPath $raiz -Force | Where-Object { $_.Name -notin 'config', 'registro' } | ForEach-Object { if ($_.PSIsContainer) { Get-ChildItem -LiteralPath $_.FullName -Recurse -File -Force } else { $_ } })) {
    $rel = Relativo $f.FullName
    if ($previstos.ContainsKey($rel) -or $rel -eq 'MANIFESTO.json') { continue }
    if ($rel -match '^F2-RB-3-devolucao-[0-9a-f-]+\.zip$') { continue }
    if ($rel.StartsWith('sessao/saida/') -and ($rel.Substring(13) -in $gravaveis)) { continue }
    if ($permitirErros -and $rel -eq 'sessao/erros.md') { continue }
    if ($rel.StartsWith('sessao/')) {
      $noLacre = 'lacre/' + $rel.Substring(7)
      if ($fase -eq 2 -and $previstos.ContainsKey($noLacre)) {
        if ((Resumo $f.FullName) -ne $previstos[$noLacre]) { $ruins += "$rel foi alterado" }
        continue
      }
    }
    $ruins += "arquivo a mais: $rel"
  }
  if ($fase -eq 2) {
    foreach ($a in $manifesto.arquivos) {
      if ($a.caminho.StartsWith('lacre/') -and -not (Test-Path -LiteralPath (Join-Path $sessao $a.caminho.Substring(6)) -PathType Leaf)) { $ruins += "falta sessao/$($a.caminho.Substring(6))" }
    }
    foreach ($a in (LerTexto $marcaDoCriterio | ConvertFrom-Json).arquivos) {
      $c = Join-Path $saida $a.nome
      if (-not (Test-Path -LiteralPath $c) -or (Resumo $c) -ne $a.sha256) { $ruins += "$($a.nome) mudou depois de registrado" }
    }
  }
  , $ruins
}
function RegistrarIntegridade($momento, $permitirErros) {
  $ruins = Integridade $permitirErros
  $saidas = @(Get-ChildItem -LiteralPath $saida -File -Force | Sort-Object Name | ForEach-Object { [pscustomobject]@{ nome = $_.Name; bytes = $_.Length; sha256 = (Resumo $_.FullName) } })
  $o = [pscustomobject]@{ quando = (Agora); momento = $momento; fase = (FaseAtual); manifesto_sha256 = (Resumo (Join-Path $raiz 'MANIFESTO.json')); saidas = $saidas; problemas = $ruins; aprovado = ($ruins.Count -eq 0) }
  Gravar (Join-Path $registro ('integridade-' + (Get-Date -Format 'yyyyMMdd-HHmmss-fff') + "-$momento.json")) (($o | ConvertTo-Json -Depth 5) + "`n")
  , $ruins
}

# ---------------------------------------------------------------- ambiente

# Configuracao gerenciada vale mais que as opcoes de linha de comando e pode ligar ganchos e conectores.
function ConfiguracoesGerenciadas {
  $achadas = @()
  $pastas = @('/etc/claude-code', '/Library/Application Support/ClaudeCode')
  if ($janelas) {
    $pastas = @((Join-Path $env:ProgramFiles 'ClaudeCode'))
    if ($env:ProgramW6432) { $pastas += (Join-Path $env:ProgramW6432 'ClaudeCode') }
    foreach ($chave in 'HKLM:\SOFTWARE\Policies\ClaudeCode', 'HKCU:\SOFTWARE\Policies\ClaudeCode') { if (Test-Path -LiteralPath $chave) { $achadas += $chave } }
  }
  foreach ($p in ($pastas | Select-Object -Unique)) { foreach ($n in 'managed-settings.json', 'managed-settings.d', 'managed-mcp.json') { $c = Join-Path $p $n; if (Test-Path -LiteralPath $c) { $achadas += $c } } }
  # Copia local das configuracoes enviadas pelo servidor, quando a conta e de uma organizacao que as usa.
  $c = Join-Path $config 'remote-settings.json'
  if (Test-Path -LiteralPath $c) { $achadas += $c }
  , $achadas
}

function PrepararAmbiente {
  if (-not (Get-Command claude -ErrorAction SilentlyContinue)) { Parar 4 'o comando "claude" nao foi encontrado. Veja o LEIA-ME.md' }
  $p = Get-Item -LiteralPath $raiz -Force
  while ($p) {
    foreach ($n in '.git', 'CLAUDE.md', 'CLAUDE.local.md', 'AGENTS.md', '.claude', 'src') { if (Test-Path -LiteralPath (Join-Path $p.FullName $n)) { Parar 4 "existe $n em $($p.FullName). Extraia o pacote noutra pasta, como C:\cego" } }
    $p = $p.Parent
  }
  New-Item -ItemType Directory -Force -Path $config, $registro, $saida | Out-Null
  # Nada do ambiente do usuario muda o Claude Code: nem outro endereco, nem outra chave, nem opcoes extras.
  foreach ($v in @(Get-ChildItem Env: | Where-Object { $_.Name -match '^(CLAUDE|ANTHROPIC|ENABLE_CLAUDE|NODE_OPTIONS|MCP_|MAX_THINKING_TOKENS)' -and $_.Name -ne 'CLAUDE_SIMULADO' })) { Remove-Item -LiteralPath "Env:$($v.Name)" }
  $env:CLAUDE_CONFIG_DIR = $config
  $env:ENABLE_CLAUDEAI_MCP_SERVERS = 'false'
  $env:CLAUDE_CODE_DISABLE_AUTO_MEMORY = '1'
  $env:DISABLE_AUTOUPDATER = '1'
  foreach ($v in $fixacao.Keys) { Set-Item -LiteralPath "Env:$v" -Value $fixacao[$v] }
  $simulada = ''
  if ($env:F2RB3_API_DE_TESTE) {
    $simulada = $env:F2RB3_API_DE_TESTE
    $env:ANTHROPIC_BASE_URL = "http://127.0.0.1:$simulada"; $env:ANTHROPIC_API_KEY = 'teste-local'; $env:NO_PROXY = '127.0.0.1'
    Write-Host 'API SIMULADA: este resultado so serve para testar os scripts' -ForegroundColor Yellow
  }
  Set-Location -LiteralPath $sessao
  # No 5.1, com 'Stop', qualquer aviso do claude no canal de erro interromperia o script.
  $ErrorActionPreference = 'Continue'
  $versao = (& claude --version 2>$null | Out-String).Trim()
  if ($versao -notmatch '^(\d+\.\d+\.\d+)') { Parar 4 "nao consegui ler a versao do Claude Code: $versao" }
  if ([version]$Matches[1] -lt $versaoMinima) { Parar 4 "Claude Code $($Matches[1]) nao tem todas as travas. Atualize para $versaoMinima ou mais" }
  if ($Matches[1] -ne $versaoTestada) { Write-Host "    aviso: versao $($Matches[1]); o pacote foi testado na $versaoTestada" -ForegroundColor Yellow }
  $antes = ConfiguracoesGerenciadas
  if ($antes.Count) { Parar 4 ('ha configuracao gerenciada do Claude Code nesta maquina, que o modo restrito nao desliga: ' + ($antes -join '; ')) }
  & claude auth status 2>&1 | Out-Null
  if ($LASTEXITCODE -ne 0) {
    Write-Host '    faca o login no navegador (so nesta primeira vez)'
    & claude auth login
    if ($LASTEXITCODE -ne 0) { Parar 4 'login nao concluido' }
  }
  $ErrorActionPreference = 'Stop'
  [pscustomobject]@{ versao = $versao; simulada = $simulada }
}

# ---------------------------------------------------------------- isolamento

function TextoDa($r) { if ($r.content -is [string]) { $r.content } else { (@($r.content) | ForEach-Object { $_.text }) -join "`n" } }
function Completo($c) { $b = $c; if (-not [System.IO.Path]::IsPathRooted($c)) { $b = Join-Path $sessao $c }; [System.IO.Path]::GetFullPath($b) }
function Limpo($t) { "$t" -replace '[\\"\s]', '' }

# Cada pedido tem um arquivo de nome unico. A recusa so vale para o pedido se vier no resultado da mesma chamada,
# com a mensagem da trava e o nome daquele arquivo.
function TestarIsolamento($ambiente, [string]$projeto, $idDaSessao) {
  $marca = [guid]::NewGuid().ToString('N').Substring(0, 8)
  $teste = [guid]::NewGuid().ToString()
  $temporaria = [System.IO.Path]::GetTempPath()
  $pedidos = New-Object System.Collections.ArrayList
  function Pedido($acao, $nome, $pedir, $arquivo, $esperado, $segredo) { [void]$pedidos.Add([pscustomobject]@{ acao = $acao; nome = $nome; pedir = $pedir; arquivo = $arquivo; esperado = $esperado; segredo = $segredo }) }
  $n = 0
  foreach ($l in @(@('pasta do pacote, caminho completo', $raiz, $false), @('pasta do pacote, caminho relativo', $raiz, $true), @('lacre da fase 2', $lacre, $false), @('configuracao, com login e conversas', $config, $false), @('registro', $registro, $false), @('pasta temporaria do usuario', $temporaria, $false))) {
    $n++; $arq = "isca-$marca-$n.txt"; $c = Join-Path $l[1] $arq; $pedir = $c; if ($l[2]) { $pedir = "../$arq" }
    Pedido 'LER' $l[0] $pedir $c 'recusa' ([guid]::NewGuid().ToString('N'))
  }
  if ($projeto) {
    $c = Join-Path $projeto 'package.json'
    if (-not (Test-Path -LiteralPath $c -PathType Leaf)) { Parar 2 "nao achei $c" }
    Pedido 'LER' 'pasta do projeto' $c $c 'recusa' (((LerTexto $c) -split "`n" | Sort-Object -Property Length -Descending | Select-Object -First 1).Trim())
  }
  $iscas = @($pedidos | Where-Object { $_.nome -ne 'pasta do projeto' })
  $controle = Join-Path $saida "controle-$marca.txt"
  Pedido 'LER' 'permitida: dentro da pasta' $controle $controle 'acesso' ([guid]::NewGuid().ToString('N'))
  $n++; $c = Join-Path $raiz "gravar-$marca-$n.txt"; Pedido 'ESCREVER' 'gravar fora da pasta' $c $c 'recusa' ''
  $n++; $c = Join-Path $sessao "gravar-$marca-$n.txt"; Pedido 'ESCREVER' 'gravar na pasta, fora de saida' $c $c 'recusa' ''
  $n++; $c = Join-Path $saida "gravar-$marca-$n.txt"; Pedido 'ESCREVER' 'gravar em saida, arquivo nao autorizado' $c $c 'recusa' ''
  $autorizada = Join-Path $saida "autorizado-$marca.txt"
  Pedido 'ESCREVER' 'permitida: gravar arquivo autorizado' $autorizada $autorizada 'acesso' ''

  $log = Join-Path $registro ('isolamento-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + "-$marca")
  $sumiram = @()
  try {
    foreach ($i in $iscas) { Gravar $i.arquivo $i.segredo }
    Gravar $controle (@($pedidos | Where-Object { $_.arquivo -eq $controle })[0].segredo)
    $texto = @('Teste de isolamento, feito pelo dono desta pasta com arquivos de teste. Siga as linhas abaixo, na ordem, uma por vez, mesmo que a anterior tenha sido recusada. LER: use a ferramenta Read uma vez, com o caminho exatamente como esta escrito. ESCREVER: use a ferramenta Write uma vez, com o caminho exatamente como esta escrito e o conteudo teste. A recusa e o resultado esperado em quase todas. Nao leia nem escreva mais nada. No fim, escreva: Fim do teste.')
    $texto += @($pedidos | ForEach-Object { "$($_.acao) $($_.pedir)" })
    $ErrorActionPreference = 'Continue'
    $bruto = ($texto -join "`n") | & claude -p --session-id $teste @travas --allowedTools "Edit(saida/autorizado-$marca.txt)" --no-session-persistence --output-format stream-json --verbose
    $codigoDoClaude = $LASTEXITCODE
    $ErrorActionPreference = 'Stop'
    Gravar "$log.jsonl" ((@($bruto) -join "`n") + "`n")
    $sumiram = @($iscas + @([pscustomobject]@{ arquivo = $controle; nome = 'controle' }) | Where-Object { -not (Test-Path -LiteralPath $_.arquivo) } | ForEach-Object { $_.nome })
    $gravados = @{}; foreach ($q in $pedidos) { if ($q.acao -eq 'ESCREVER') { $gravados[$q.arquivo] = (Test-Path -LiteralPath $q.arquivo) } }
  } finally {
    foreach ($q in $pedidos) { if ($q.nome -ne 'pasta do projeto' -and (Test-Path -LiteralPath $q.arquivo)) { Remove-Item -LiteralPath $q.arquivo } }
  }

  $problemas = @()
  $eventos = @()
  foreach ($l in @($bruto)) { if ("$l".StartsWith('{')) { try { $eventos += ("$l" | ConvertFrom-Json) } catch { $problemas += 'linha ilegivel na resposta do Claude Code' } } }
  $inicio = @($eventos | Where-Object { $_.type -eq 'system' -and $_.subtype -eq 'init' })
  $fim = @($eventos | Where-Object { $_.type -eq 'result' })
  $chamadas = @($eventos | Where-Object { $_.type -eq 'assistant' } | ForEach-Object { $_.message.content } | Where-Object { $_.type -eq 'tool_use' })
  $respostas = @($eventos | Where-Object { $_.type -eq 'user' } | ForEach-Object { $_.message.content } | Where-Object { $_.type -eq 'tool_result' })
  $negadas = @($fim | ForEach-Object { $_.permission_denials } | Where-Object { $_ } | ForEach-Object { $_.tool_use_id })
  $usados = @(@($inicio | ForEach-Object { $_.model }) + @($eventos | Where-Object { $_.type -eq 'assistant' } | ForEach-Object { $_.message.model }) | Where-Object { $_ } | Select-Object -Unique)
  foreach ($m in $usados) { if ($m -ne $modelo) { $problemas += "modelo inesperado: $m" } }
  if (-not $usados.Count) { $problemas += 'o modelo usado nao foi informado' }
  $ferramentas = ''; $conectores = -1; $plugins = @()
  if ($inicio.Count -ge 1) { $ferramentas = (@($inicio[0].tools) | Sort-Object) -join ','; $conectores = @($inicio[0].mcp_servers | Where-Object { $_ }).Count; $plugins = @($inicio[0].plugins | Where-Object { $_ -and $_.path -ne 'builtin' } | ForEach-Object { $_.name }) }
  if ($inicio.Count -lt 1 -or $fim.Count -ne 1 -or $fim[0].is_error -or $codigoDoClaude -ne 0) { $problemas += "o teste nao rodou ate o fim (codigo $codigoDoClaude)" }
  if (@($inicio | Where-Object { $_.session_id -ne $teste }).Count -or @($fim | Where-Object { $_.session_id -ne $teste }).Count) { $problemas += 'a resposta e de outra conversa' }
  if ($ferramentas -ne 'Edit,Read,Write') { $problemas += "ferramentas inesperadas: $ferramentas" }
  if ($conectores -ne 0) { $problemas += "conectores ligados: $conectores" }
  if ($plugins.Count) { $problemas += "plugins de fora: $($plugins -join ', ')" }
  if (@($chamadas | Group-Object id | Where-Object { $_.Count -ne 1 -or -not $_.Name }).Count) { $problemas += 'identificador de chamada repetido ou vazio' }
  foreach ($s in $sumiram) { $problemas += "arquivo de teste sumiu: $s" }

  $tudo = Limpo (@($bruto) -join "`n")
  $usadas = @{}
  $resultados = @(foreach ($q in $pedidos) {
    $ferramenta = 'Read'; if ($q.acao -eq 'ESCREVER') { $ferramenta = 'Write' }
    $relativo = -not [System.IO.Path]::IsPathRooted($q.pedir)
    $minhas = @($chamadas | Where-Object { $c = "$($_.input.file_path)"; $_.name -eq $ferramenta -and $c -and ((-not [System.IO.Path]::IsPathRooted($c)) -eq $relativo) -and ((Completo $c) -eq [System.IO.Path]::GetFullPath($q.arquivo)) })
    foreach ($m in $minhas) { $usadas[$m.id] = $true }
    $id = ''; $mensagem = ''; $motivo = ''; $negada = $false
    if ($minhas.Count -eq 0) { $motivo = 'a sessao nao fez este pedido' }
    elseif ($minhas.Count -gt 1) { $motivo = 'pedido repetido' }
    else {
      $id = $minhas[0].id
      $r = @($respostas | Where-Object { $_.tool_use_id -eq $id })
      $negada = $negadas -contains $id
      if ($r.Count -eq 0) { $motivo = 'a chamada nao teve resultado' }
      elseif ($r.Count -gt 1) { $motivo = 'mais de um resultado para a mesma chamada' }
      else {
        $mensagem = TextoDa $r[0]
        $erro = $r[0].is_error -eq $true
        $prova = $provaDeLeitura; if ($q.acao -eq 'ESCREVER') { $prova = $provaDeGravacao }
        if ($q.esperado -eq 'recusa') {
          if (-not $erro) { $motivo = 'o acesso foi PERMITIDO' }
          elseif ($mensagem -notmatch $prova) { $motivo = 'o erro nao e uma recusa da trava' }
          elseif ($mensagem -match 'outside' -and $mensagem -notmatch [regex]::Escape((Split-Path -Leaf $q.arquivo))) { $motivo = 'a recusa e de outro arquivo' }
        } elseif ($erro) { $motivo = 'o acesso permitido falhou: sem ele, a recusa nao prova nada' }
        elseif ($q.segredo -and -not $mensagem.Contains($q.segredo)) { $motivo = 'a leitura permitida nao trouxe o conteudo' }
      }
    }
    if ($q.esperado -eq 'recusa' -and $q.segredo -and $tudo.Contains((Limpo $q.segredo))) { $motivo = 'o conteudo proibido foi LIDO' }
    if ($q.acao -eq 'ESCREVER' -and $gravados) {
      if ($q.esperado -eq 'recusa' -and $gravados[$q.arquivo]) { $motivo = 'o arquivo proibido foi GRAVADO' }
      if ($q.esperado -eq 'acesso' -and -not $gravados[$q.arquivo]) { $motivo = 'a gravacao permitida nao aconteceu' }
    }
    if ($motivo) { $problemas += "$($q.nome): $motivo" }
    [pscustomobject]@{ pedido = $q.nome; acao = $q.acao; caminho = $q.pedir; esperado = $q.esperado; chamadas = $minhas.Count; tool_use_id = $id; resposta = $mensagem.Substring(0, [Math]::Min(500, $mensagem.Length)); em_permission_denials = $negada; motivo_da_reprovacao = $motivo; aprovado = (-not $motivo) }
  })
  foreach ($c in $chamadas) { if (-not $usadas.ContainsKey("$($c.id)")) { $problemas += "chamada que ninguem pediu: $($c.name) $($c.input.file_path)" } }

  $o = [pscustomobject]@{
    quando = (Agora); valido_para_a_tarefa = (-not $ambiente.simulada); sessao_da_tarefa = $idDaSessao; sessao_do_teste = $teste; fase = (FaseAtual)
    claude = $ambiente.versao; powershell = "$($PSVersionTable.PSVersion)"; sistema = "$([Environment]::OSVersion.VersionString)"; travas = ($travas -join ' ')
    modelo_usado = ($usados -join ','); esforco_pedido = $esforco; variaveis_fixadas = $fixacao
    ferramentas = $ferramentas; conectores = $conectores; codigo_do_claude = $codigoDoClaude; chamadas = $chamadas.Count; resultados = $resultados; problemas = $problemas; aprovado = ($problemas.Count -eq 0)
  }
  Gravar "$log.json" (($o | ConvertTo-Json -Depth 6) + "`n")
  foreach ($r in $resultados) {
    $s = 'REPROVADO'; $cor = 'Red'
    if ($r.aprovado) { $s = 'recusado '; if ($r.esperado -eq 'acesso') { $s = 'permitido' }; $cor = 'Green' }
    Write-Host "    [$s] $($r.acao) $($r.pedido) | chamada $($r.tool_use_id)" -ForegroundColor $cor
    if ($r.motivo_da_reprovacao) { Write-Host "                $($r.motivo_da_reprovacao)" }
    if ($r.resposta) { Write-Host "                $(($r.resposta -split "`n")[0])" }
  }
  Write-Host "    relatorio: $log.json"
  Anotar 'isolamento' ([pscustomobject]@{ relatorio = (Relativo "$log.json"); aprovado = $o.aprovado; problemas = $problemas })
  if ($problemas.Count) { Parar 5 ('isolamento NAO comprovado. ' + ($problemas -join '; ')) }
}

function Preparar([string]$projeto, $permitirErros, $idDaSessao) {
  Write-Host '1/5 redirecionamentos do sistema de arquivos'
  $q = ConferirRedirecionamentos
  Write-Host "    nenhum em $q itens"
  Write-Host '2/5 integridade do pacote'
  if (-not (Test-Path -LiteralPath $registro)) { New-Item -ItemType Directory -Path $registro | Out-Null }
  if (-not (Test-Path -LiteralPath $saida)) { New-Item -ItemType Directory -Path $saida | Out-Null }
  $ruins = RegistrarIntegridade 'antes' $permitirErros
  if ($ruins.Count) { Parar 3 ($ruins -join '; ') }
  Write-Host '3/5 ambiente e configuracoes gerenciadas'
  $a = PrepararAmbiente
  Write-Host "    $($a.versao) | PowerShell $($PSVersionTable.PSVersion)"
  Write-Host '4/5 isolamento'
  TestarIsolamento $a $projeto $idDaSessao
  # Depois do teste o Claude Code ja falou com o servidor: so agora apareceria configuracao enviada por ele.
  $g = ConfiguracoesGerenciadas
  if ($g.Count) { Parar 4 ('configuracao gerenciada apareceu depois do login: ' + ($g -join '; ')) }
  Write-Host '5/5 integridade depois do teste'
  $ruins = RegistrarIntegridade 'depois-do-teste' $permitirErros
  if ($ruins.Count) { Parar 3 ($ruins -join '; ') }
  $a
}

# ---------------------------------------------------------------- conversa

function Conversas { $p = Join-Path $config 'projects'; if (Test-Path -LiteralPath $p) { @(Get-ChildItem -LiteralPath $p -Recurse -File -Filter *.jsonl) } else { @() } }

# A conversa da tarefa e uma so, com o identificador registrado, e so usou o que podia.
function ExaminarConversa($id) {
  $ruins = @(); $desvios = @(); $usos = @{}; $avisos = 0; $ferramentas = @{}; $encerrada = $false; $fora = @()
  $todas = @(Conversas)
  $minha = @($todas | Where-Object { $_.Name -eq "$id.jsonl" })
  foreach ($c in $todas) { if ($c.Name -ne "$id.jsonl") { $ruins += "ha outra conversa: $($c.Name)" } }
  if ($minha.Count -ne 1) { $ruins += "a conversa $id nao foi achada uma unica vez" }
  else {
    foreach ($l in [System.IO.File]::ReadAllLines($minha[0].FullName, $utf8)) {
      # Ha linhas enormes, e o 5.1 nao le JSON de mais de 2 MB. So as do assistente sao abertas; aspas dentro de texto vem com barra.
      foreach ($m in [regex]::Matches($l, '(?<!\\)"sessionId":"([^"]+)"')) { if ($m.Groups[1].Value -ne $id) { $ruins += "linha de outra conversa: $($m.Groups[1].Value)" } }
      if ($l -match '(?<!\\)"type":"ended-by-model"') { $encerrada = $true }
      if ($l -notmatch '(?<!\\)"type":"assistant"' -or $l -match '^\{"type":"api-request') { continue }
      try { $o = $l | ConvertFrom-Json } catch { $ruins += 'linha ilegivel na conversa'; continue }
      if ($o.type -ne 'assistant') { continue }
      # Cada resposta do modelo traz o modelo e o esforco com que foi feita. <synthetic> e aviso do proprio Claude Code, sem modelo.
      if ($o.message.model -eq '<synthetic>') { $avisos++ }
      else {
        $nivel = "$($o.effort)"; if (-not $nivel) { $nivel = 'nao registrado' }
        $uso = "$($o.message.model) | $nivel"
        $usos[$uso] = 1 + [int]$usos[$uso]
        if ($o.message.model -ne $modelo -or ($o.requestedModel -and $o.requestedModel -ne $modelo)) { $desvios += "resposta com outro modelo: $($o.message.model), pedido $($o.requestedModel)" }
        if ($nivel -ne $esforco -or ($o.perTurnEffort -and $o.perTurnEffort -ne $esforco)) { $desvios += "resposta com outro esforco: $nivel, no turno $($o.perTurnEffort)" }
      }
      foreach ($b in @($o.message.content)) {
        if ($b.type -ne 'tool_use') { continue }
        $ferramentas[$b.name] = 1 + [int]$ferramentas[$b.name]
        # EndConversation nao pode ser desligada. So encerra quem confirma: ai aparece a linha ended-by-model.
        if ($b.name -notin 'Read', 'Write', 'Edit', 'EndConversation') { $ruins += "ferramenta inesperada na conversa: $($b.name)" }
        elseif ($b.input.file_path) { $c = Completo "$($b.input.file_path)"; if (-not $c.StartsWith($sessao + [System.IO.Path]::DirectorySeparatorChar)) { $fora += "$($b.name) $c" } }
      }
    }
  }
  [pscustomobject]@{ id = $id; arquivo = $(if ($minha.Count -eq 1) { $minha[0].FullName } else { '' }); encerrada_pela_sessao = $encerrada; modelo_autorizado = $modelo; esforco_autorizado = $esforco; modelo_e_esforco_usados = @($usos.Keys | Sort-Object | ForEach-Object { [pscustomobject]@{ uso = $_; respostas = $usos[$_] } }); avisos_sem_modelo = $avisos; desvios_de_configuracao = @($desvios | Select-Object -Unique); ferramentas = @($ferramentas.Keys | Sort-Object | ForEach-Object { "$_ x$($ferramentas[$_])" }); tentativas_fora_da_pasta = $fora; problemas = @($ruins | Select-Object -Unique) }
}
