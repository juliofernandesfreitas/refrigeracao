<#
.SYNOPSIS
    Coleta inicial (Etapa 02A - Parte 1) de diagnostico e baseline do Samsung Galaxy S25 Ultra via ADB.

.DESCRIPTION
    Script exclusivamente de leitura para Windows PowerShell / PowerShell 7+.
    Detecta o aparelho via ADB, verifica resolucao, taxa de atualizacao, versao do Android,
    estado da bateria, memoria, CPU e estado termico, salvando tudo com data e hora
    em uma pasta de relatorios.

    NAO altera configuracoes do aparelho, NAO instala aplicativos e NAO executa Vulkan.

.PARAMETER Serial
    Numero de serie opcional do dispositivo ADB (util quando houver mais de um aparelho conectado).

.PARAMETER AdbPath
    Caminho opcional para o executavel adb.exe (caso nao esteja no PATH do Windows).

.PARAMETER PastaRelatorios
    Pasta raiz onde os relatorios serao gravados. Padrao: "<repositorio>\relatorios\baseline-s25u".

.EXAMPLE
    powershell -ExecutionPolicy Bypass -File .\tools\medir-simulador\coletar-baseline-s25u.ps1
#>

[CmdletBinding()]
param(
    [string]$Serial = "",
    [string]$AdbPath = "",
    [string]$PastaRelatorios = ""
)

$ErrorActionPreference = "Stop"

try {
    [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
} catch {
    # Ignora caso o host nao suporte redefinicao de encoding
}

function Escrever-Titulo {
    param([string]$Texto)
    Write-Host ""
    Write-Host "==================================================================" -ForegroundColor Cyan
    Write-Host "  $Texto" -ForegroundColor Cyan
    Write-Host "==================================================================" -ForegroundColor Cyan
}

function Escrever-Passo {
    param([string]$Etapa, [string]$Mensagem)
    Write-Host "[$Etapa] $Mensagem" -ForegroundColor Yellow
}

function Escrever-Ok {
    param([string]$Mensagem)
    Write-Host "  [OK] $Mensagem" -ForegroundColor Green
}

function Escrever-Aviso {
    param([string]$Mensagem)
    Write-Host "  [AVISO] $Mensagem" -ForegroundColor DarkYellow
}

function Escrever-Erro {
    param([string]$Mensagem)
    Write-Host "  [ERRO] $Mensagem" -ForegroundColor Red
}

function Resolver-Adb {
    param([string]$CaminhoInformado)

    if (-not [string]::IsNullOrWhiteSpace($CaminhoInformado)) {
        if (Test-Path -LiteralPath $CaminhoInformado) {
            return (Resolve-Path -LiteralPath $CaminhoInformado).Path
        }
        throw "O caminho informado em -AdbPath nao foi encontrado: $CaminhoInformado"
    }

    $cmd = Get-Command adb -ErrorAction SilentlyContinue
    if ($cmd) {
        return $cmd.Source
    }

    $candidatos = @(
        "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe",
        "$env:ANDROID_HOME\platform-tools\adb.exe",
        "$env:ANDROID_SDK_ROOT\platform-tools\adb.exe",
        "C:\Android\platform-tools\adb.exe",
        "C:\platform-tools\adb.exe"
    ) | Where-Object { -not [string]::IsNullOrWhiteSpace($_) }

    foreach ($c in $candidatos) {
        if (Test-Path -LiteralPath $c) {
            return $c
        }
    }

    return $null
}

function Executar-Adb {
    param(
        [Parameter(Mandatory = $true)][string]$Exe,
        [Parameter(Mandatory = $true)][string[]]$Args,
        [switch]$Critico
    )

    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $Exe
    $psi.Arguments = ($Args | ForEach-Object {
        if ($_ -match '[\s"]') { '"' + ($_ -replace '"', '\"') + '"' } else { $_ }
    }) -join ' '
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.UseShellExecute = $false
    $psi.CreateNoWindow = $true
    $psi.StandardOutputEncoding = [System.Text.Encoding]::UTF8
    $psi.StandardErrorEncoding = [System.Text.Encoding]::UTF8

    $proc = New-Object System.Diagnostics.Process
    $proc.StartInfo = $psi

    try {
        [void]$proc.Start()
        $stdout = $proc.StandardOutput.ReadToEnd()
        $stderr = $proc.StandardError.ReadToEnd()
        $proc.WaitForExit()
    } catch {
        throw "Falha ao executar o ADB: $($_.Exception.Message)"
    }

    $combinado = ($stdout + "`n" + $stderr).Trim()

    if ($combinado -match "device '.*' not found|device offline|no devices/emulators found|protocol fault|closed") {
        if ($Critico) {
            throw "O aparelho foi desconectado ou ficou offline durante a coleta. Reconecte o cabo USB (ou ADB Wi-Fi) e execute novamente."
        }
    }

    $permissaoNegada = ($combinado -match "Permission denied|SecurityException|not allowed|inaccessible")

    return [PSCustomObject]@{
        Codigo          = $proc.ExitCode
        Saida           = $stdout.Trim()
        Erro            = $stderr.Trim()
        PermissaoNegada = $permissaoNegada
        Sucesso         = ($proc.ExitCode -eq 0 -and -not $permissaoNegada)
    }
}

function Executar-ShellAdb {
    param(
        [Parameter(Mandatory = $true)][string]$Exe,
        [Parameter(Mandatory = $true)][string]$DeviceSerial,
        [Parameter(Mandatory = $true)][string]$ComandoShell,
        [switch]$Critico
    )
    return Executar-Adb -Exe $Exe -Args @("-s", $DeviceSerial, "shell", $ComandoShell) -Critico:$Critico
}

function Obter-PropAdb {
    param(
        [string]$Exe,
        [string]$DeviceSerial,
        [string]$Prop
    )
    $res = Executar-ShellAdb -Exe $Exe -DeviceSerial $DeviceSerial -ComandoShell "getprop $Prop"
    if ($res.Codigo -eq 0) {
        return $res.Saida.Trim()
    }
    return ""
}

function Mostrar-InstrucoesAdb {
    Write-Host ""
    Write-Host "Como preparar o Galaxy S25 Ultra e o Windows:" -ForegroundColor White
    Write-Host "  1. No celular: Configuracoes > Sobre o telefone > Informacoes do software > toque 7x em 'Numero de compilacao'."
    Write-Host "  2. Volte em Configuracoes > Opcoes do desenvolvedor > ative 'Depuracao USB'."
    Write-Host "  3. Conecte o cabo USB no PC e aceite o aviso 'Permitir depuracao USB?' na tela do celular."
    Write-Host "  4. No Windows: instale o Android Platform Tools (adb.exe) e adicione ao PATH, ou passe -AdbPath 'C:\...\adb.exe'."
    Write-Host ""
}

# ==============================================================================
# INICIO DA EXECUCAO
# ==============================================================================

Escrever-Titulo "ETAPA 02A (Parte 1) - Diagnostico e Baseline Inicial S25 Ultra"
Write-Host "Modo: SOMENTE LEITURA (nao altera configuracoes nem instala aplicativos)." -ForegroundColor Gray

# 1. Localizar ADB
Escrever-Passo "1/5" "Localizando executavel ADB no Windows..."
$adbExe = Resolver-Adb -CaminhoInformado $AdbPath
if (-not $adbExe) {
    Escrever-Erro "ADB (adb.exe) nao encontrado no PATH nem nas pastas padrao do Android SDK."
    Mostrar-InstrucoesAdb
    exit 1
}
Escrever-Ok "ADB encontrado: $adbExe"

# Iniciar servidor ADB de forma segura
$startSrv = Executar-Adb -Exe $adbExe -Args @("start-server")
if ($startSrv.Codigo -ne 0) {
    Escrever-Erro "Nao foi possivel iniciar o servidor ADB: $($startSrv.Erro)"
    exit 1
}

# 2. Detectar dispositivos e validar autorizacao
Escrever-Passo "2/5" "Detectando aparelhos conectados via ADB..."
$devRes = Executar-Adb -Exe $adbExe -Args @("devices", "-l")
if ($devRes.Codigo -ne 0) {
    Escrever-Erro "Falha ao listar dispositivos ADB: $($devRes.Erro)"
    exit 1
}

$linhas = $devRes.Saida -split "`r?`n" | Where-Object { $_ -and ($_ -notmatch "^List of devices attached") }
$dispositivos = @()
foreach ($linha in $linhas) {
    if ($linha -match "^(\S+)\s+(device|unauthorized|offline|recovery|sideload)(.*)$") {
        $dispositivos += [PSCustomObject]@{
            Serial = $Matches[1]
            Estado = $Matches[2]
            Info   = $Matches[3].Trim()
        }
    }
}

if ($dispositivos.Count -eq 0) {
    Escrever-Erro "Nenhum aparelho Android encontrado via ADB."
    Mostrar-InstrucoesAdb
    exit 2
}

$naoAutorizados = $dispositivos | Where-Object { $_.Estado -eq "unauthorized" }
$offline        = $dispositivos | Where-Object { $_.Estado -eq "offline" }
$prontos        = $dispositivos | Where-Object { $_.Estado -eq "device" }

if ($prontos.Count -eq 0) {
    if ($naoAutorizados.Count -gt 0) {
        Escrever-Erro "Aparelho conectado, mas SEM PERMISSAO de depuracao USB (estado: unauthorized)."
        Write-Host "  -> Desbloqueie a tela do Galaxy S25 Ultra e toque em 'Permitir' no dialogo de depuracao USB." -ForegroundColor White
    } elseif ($offline.Count -gt 0) {
        Escrever-Erro "Aparelho em estado OFFLINE. Desconecte e reconecte o cabo USB ou reinicie a depuracao USB."
    } else {
        Escrever-Erro "Nenhum aparelho pronto para leitura."
    }
    exit 3
}

$alvoSerial = $Serial
if ([string]::IsNullOrWhiteSpace($alvoSerial)) {
    if ($prontos.Count -eq 1) {
        $alvoSerial = $prontos[0].Serial
    } else {
        $s25Candidato = $prontos | Where-Object { $_.Info -match "SM_S938|S938|S25" } | Select-Object -First 1
        if ($s25Candidato) {
            $alvoSerial = $s25Candidato.Serial
            Escrever-Aviso "Varios aparelhos conectados; selecionado automaticamente o candidato S25 Ultra: $alvoSerial"
        } else {
            Escrever-Erro "Mais de um aparelho conectado. Execute novamente informando -Serial <id>:"
            $prontos | ForEach-Object { Write-Host "  - $($_.Serial) ($($_.Info))" }
            exit 4
        }
    }
} else {
    $existe = $prontos | Where-Object { $_.Serial -eq $alvoSerial }
    if (-not $existe) {
        Escrever-Erro "O serial '$alvoSerial' nao esta pronto (ou nao autorizado)."
        exit 4
    }
}

$fabricante = Obter-PropAdb -Exe $adbExe -DeviceSerial $alvoSerial -Prop "ro.product.manufacturer"
$modelo     = Obter-PropAdb -Exe $adbExe -DeviceSerial $alvoSerial -Prop "ro.product.model"
$nomeComerc = Obter-PropAdb -Exe $adbExe -DeviceSerial $alvoSerial -Prop "ro.product.marketname"
$codinome   = Obter-PropAdb -Exe $adbExe -DeviceSerial $alvoSerial -Prop "ro.product.device"
$socModelo  = Obter-PropAdb -Exe $adbExe -DeviceSerial $alvoSerial -Prop "ro.soc.model"

$ehS25Ultra = ($modelo -match "^SM-S938") -or ($nomeComerc -match "S25 Ultra") -or ($codinome -match "pa3q")
if ($ehS25Ultra) {
    Escrever-Ok "Samsung Galaxy S25 Ultra detectado ($modelo / $nomeComerc, serial $alvoSerial)."
} else {
    Escrever-Aviso "Aparelho detectado: $fabricante $modelo ($nomeComerc) [$alvoSerial] - nao corresponde ao codigo padrao do S25 Ultra (SM-S938*). Coleta continuara normalmente."
}

# Preparar pasta de relatorios
$raizRepo = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
if ([string]::IsNullOrWhiteSpace($PastaRelatorios)) {
    $PastaRelatorios = Join-Path $raizRepo "relatorios\baseline-s25u"
}
$carimbo = Get-Date -Format "yyyy-MM-dd_HH-mm-ss"
$pastaExecucao = Join-Path $PastaRelatorios $carimbo
$pastaBrutos   = Join-Path $pastaExecucao "brutos"
New-Item -ItemType Directory -Path $pastaBrutos -Force | Out-Null

# 3. Verificar resolucao, taxa de atualizacao, Android e bateria
Escrever-Passo "3/5" "Coletando tela (resolucao e Hz), versao do Android e bateria..."

$androidRelease = Obter-PropAdb -Exe $adbExe -DeviceSerial $alvoSerial -Prop "ro.build.version.release"
$androidSdk     = Obter-PropAdb -Exe $adbExe -DeviceSerial $alvoSerial -Prop "ro.build.version.sdk"
$patchSeguranca = Obter-PropAdb -Exe $adbExe -DeviceSerial $alvoSerial -Prop "ro.build.version.security_patch"
$buildId        = Obter-PropAdb -Exe $adbExe -DeviceSerial $alvoSerial -Prop "ro.build.display.id"

$pageSizeRes = Executar-ShellAdb -Exe $adbExe -DeviceSerial $alvoSerial -ComandoShell "getconf PAGE_SIZE" -Critico
$pageSize    = if ($pageSizeRes.Sucesso) { $pageSizeRes.Saida } else { "Indisponivel" }

$wmSizeRes    = Executar-ShellAdb -Exe $adbExe -DeviceSerial $alvoSerial -ComandoShell "wm size" -Critico
$wmDensityRes = Executar-ShellAdb -Exe $adbExe -DeviceSerial $alvoSerial -ComandoShell "wm density" -Critico
$displayRes   = Executar-ShellAdb -Exe $adbExe -DeviceSerial $alvoSerial -ComandoShell "dumpsys display" -Critico
$batteryRes   = Executar-ShellAdb -Exe $adbExe -DeviceSerial $alvoSerial -ComandoShell "dumpsys battery" -Critico
$webviewRes   = Executar-ShellAdb -Exe $adbExe -DeviceSerial $alvoSerial -ComandoShell "dumpsys package com.google.android.webview"
$appPkgRes    = Executar-ShellAdb -Exe $adbExe -DeviceSerial $alvoSerial -ComandoShell "dumpsys package app.refrigeracao.campo"

# Extrair resolucao e taxa de atualizacao
$resolucaoTexto = ($wmSizeRes.Saida -split "`r?`n" | Where-Object { $_ -match "size:" } | Select-Object -Last 1)
if (-not $resolucaoTexto) { $resolucaoTexto = $wmSizeRes.Saida }

$densidadeTexto = ($wmDensityRes.Saida -split "`r?`n" | Where-Object { $_ -match "density:" } | Select-Object -Last 1)
if (-not $densidadeTexto) { $densidadeTexto = $wmDensityRes.Saida }

$taxaAtual = "Nao identificada"
if ($displayRes.Saida -match "mRefreshRate[=:\s]+([0-9]+(?:\.[0-9]+)?)") {
    $taxaAtual = "$($Matches[1]) Hz"
} elseif ($displayRes.Saida -match "renderFrameRate\s+([0-9]+(?:\.[0-9]+)?)") {
    $taxaAtual = "$($Matches[1]) Hz"
} elseif ($displayRes.Saida -match "fps=([0-9]+(?:\.[0-9]+)?)") {
    $taxaAtual = "$($Matches[1]) Hz"
}

$modoAtivoLinha = ($displayRes.Saida -split "`r?`n" | Where-Object { $_ -match "mActiveMode|mBaseDisplayInfo|DisplayMode" } | Select-Object -First 3) -join " | "

# Extrair bateria
$batNivel = "N/D"; $batTempC = "N/D"; $batTensaoMv = "N/D"; $batStatus = "N/D"; $batCabo = @()
if ($batteryRes.Saida -match "level:\s*(\d+)") { $batNivel = "$($Matches[1])%" }
if ($batteryRes.Saida -match "temperature:\s*(\d+)") {
    $batTempC = [math]::Round(([double]$Matches[1] / 10.0), 1).ToString([System.Globalization.CultureInfo]::InvariantCulture) + " C"
}
if ($batteryRes.Saida -match "voltage:\s*(\d+)") { $batTensaoMv = "$($Matches[1]) mV" }
if ($batteryRes.Saida -match "status:\s*(\d+)") {
    $mapaStatus = @{ "1"="Desconhecido"; "2"="Carregando"; "3"="Descarregando"; "4"="Nao carregando"; "5"="Completa" }
    $batStatus = if ($mapaStatus.ContainsKey($Matches[1])) { $mapaStatus[$Matches[1]] } else { $Matches[1] }
}
if ($batteryRes.Saida -match "AC powered:\s*true")       { $batCabo += "AC" }
if ($batteryRes.Saida -match "USB powered:\s*true")      { $batCabo += "USB" }
if ($batteryRes.Saida -match "Wireless powered:\s*true") { $batCabo += "Sem fio" }
$fonteEnergia = if ($batCabo.Count -gt 0) { $batCabo -join ", " } else { "Bateria (sem cabo)" }

$webviewVersao = "Nao identificada"
if ($webviewRes.Saida -match "versionName=([^\s]+)") { $webviewVersao = $Matches[1] }

$appVersao = "Nao instalado ou inacessivel"
if ($appPkgRes.Saida -match "versionName=([^\s]+)") {
    $appVersao = $Matches[1]
    if ($appPkgRes.Saida -match "versionCode=(\d+)") { $appVersao += " (code $($Matches[1]))" }
}

Escrever-Ok "Tela: $resolucaoTexto | $densidadeTexto | Taxa: $taxaAtual"
Escrever-Ok "Android $androidRelease (API $androidSdk, PAGE_SIZE=$pageSize) | WebView: $webviewVersao"
Escrever-Ok "Bateria: $batNivel ($batStatus, $fonteEnergia), Temp: $batTempC, Tensao: $batTensaoMv"

# 4. Coletar memoria, CPU e estado termico
Escrever-Passo "4/5" "Coletando informacoes basicas de memoria, CPU e estado termico..."

$memProcRes = Executar-ShellAdb -Exe $adbExe -DeviceSerial $alvoSerial -ComandoShell "cat /proc/meminfo" -Critico
$memAppRes  = Executar-ShellAdb -Exe $adbExe -DeviceSerial $alvoSerial -ComandoShell "dumpsys meminfo app.refrigeracao.campo"
$cpuNproc   = Executar-ShellAdb -Exe $adbExe -DeviceSerial $alvoSerial -ComandoShell "nproc"
$cpuInfoRes = Executar-ShellAdb -Exe $adbExe -DeviceSerial $alvoSerial -ComandoShell "dumpsys cpuinfo"
$cpuFreqRes = Executar-ShellAdb -Exe $adbExe -DeviceSerial $alvoSerial -ComandoShell "head -n 1 /sys/devices/system/cpu/cpu*/cpufreq/scaling_cur_freq 2>/dev/null"
$thermalRes = Executar-ShellAdb -Exe $adbExe -DeviceSerial $alvoSerial -ComandoShell "dumpsys thermalservice" -Critico

$memTotalMb = "N/D"; $memDispMb = "N/D"
if ($memProcRes.Saida -match "MemTotal:\s*(\d+)\s*kB")     { $memTotalMb = [math]::Round([double]$Matches[1] / 1024.0, 0).ToString() + " MB" }
if ($memProcRes.Saida -match "MemAvailable:\s*(\d+)\s*kB") { $memDispMb  = [math]::Round([double]$Matches[1] / 1024.0, 0).ToString() + " MB" }

$appPssMb = "App nao esta em execucao (ou sem permissao)"
if ($memAppRes.Sucesso -and ($memAppRes.Saida -match "TOTAL PSS:\s*(\d+)")) {
    $appPssMb = [math]::Round([double]$Matches[1] / 1024.0, 1).ToString([System.Globalization.CultureInfo]::InvariantCulture) + " MB"
} elseif ($memAppRes.PermissaoNegada) {
    $appPssMb = "Permissao negada pelo sistema"
}

$nucleosCpu = if ($cpuNproc.Sucesso) { $cpuNproc.Saida } else { "N/D" }
$cpuCargaLinha = ($cpuInfoRes.Saida -split "`r?`n" | Where-Object { $_ -match "TOTAL:" } | Select-Object -First 1)
if (-not $cpuCargaLinha) { $cpuCargaLinha = "Indisponivel" }

$thermalStatus = "Nao informado"
if ($thermalRes.Saida -match "Thermal Status:\s*(\d+)\s*\(([^)]+)\)") {
    $thermalStatus = "$($Matches[1]) ($($Matches[2]))"
} elseif ($thermalRes.Saida -match "Thermal Status:\s*(\S+)") {
    $thermalStatus = $Matches[1]
} elseif ($thermalRes.PermissaoNegada) {
    $thermalStatus = "Permissao negada para thermalservice"
}

$freqsResumo = if ($cpuFreqRes.Sucesso -and -not [string]::IsNullOrWhiteSpace($cpuFreqRes.Saida)) {
    "Coletadas (ver brutos/cpu_freq.txt)"
} else {
    "Restrito pelo SELinux/sem root (normal em aparelho comercial)"
}

Escrever-Ok "Memoria sistema: Total $memTotalMb | Disponivel $memDispMb | App PSS: $appPssMb"
Escrever-Ok "CPU: $nucleosCpu nucleos ($socModelo) | $cpuCargaLinha"
Escrever-Ok "Termica: ThermalStatus = $thermalStatus"

# 5. Salvar arquivos brutos, JSON e resumo
Escrever-Passo "5/5" "Salvando relatorios em '$pastaExecucao'..."

@{
    "wm_size_density.txt" = ($wmSizeRes.Saida + "`n" + $wmDensityRes.Saida)
    "display.txt"         = $displayRes.Saida
    "battery.txt"         = $batteryRes.Saida
    "meminfo_sistema.txt" = $memProcRes.Saida
    "meminfo_app.txt"     = ($memAppRes.Saida + "`n" + $memAppRes.Erro).Trim()
    "cpuinfo.txt"         = $cpuInfoRes.Saida
    "cpu_freq.txt"        = ($cpuFreqRes.Saida + "`n" + $cpuFreqRes.Erro).Trim()
    "thermalservice.txt"  = $thermalRes.Saida
    "webview.txt"         = ($webviewRes.Saida -split "`r?`n" | Select-Object -First 40) -join "`n"
    "app_package.txt"     = ($appPkgRes.Saida -split "`r?`n" | Select-Object -First 40) -join "`n"
}.GetEnumerator() | ForEach-Object {
    Set-Content -LiteralPath (Join-Path $pastaBrutos $_.Key) -Value $_.Value -Encoding UTF8
}

$dadosEstruturados = [ordered]@{
    dataHoraColeta      = (Get-Date).ToString("o")
    etapa               = "02A-Parte1 (Baseline Inicial Somente Leitura)"
    dispositivo         = [ordered]@{
        serial          = $alvoSerial
        fabricante      = $fabricante
        modelo          = $modelo
        nomeComercial   = $nomeComerc
        codinome        = $codinome
        soc             = $socModelo
        identificadoS25 = $ehS25Ultra
    }
    sistema             = [ordered]@{
        androidVersao   = $androidRelease
        androidSdk      = $androidSdk
        patchSeguranca  = $patchSeguranca
        buildId         = $buildId
        pageSizeBytes   = $pageSize
        webviewVersao   = $webviewVersao
        appRefrigeracao = $appVersao
    }
    tela                = [ordered]@{
        resolucao       = $resolucaoTexto
        densidade       = $densidadeTexto
        taxaAtualizacao = $taxaAtual
        infoModoAtivo   = $modoAtivoLinha
    }
    bateria             = [ordered]@{
        nivel           = $batNivel
        estado          = $batStatus
        fonteEnergia    = $fonteEnergia
        temperatura     = $batTempC
        tensao          = $batTensaoMv
    }
    memoria             = [ordered]@{
        totalSistema    = $memTotalMb
        disponivel      = $memDispMb
        appPss          = $appPssMb
    }
    cpu                 = [ordered]@{
        nucleos         = $nucleosCpu
        resumoCarga     = $cpuCargaLinha.Trim()
        frequenciasSys  = $freqsResumo
    }
    termica             = [ordered]@{
        thermalStatus   = $thermalStatus
    }
}

$caminhoJson   = Join-Path $pastaExecucao "dados-baseline-02a.json"
$caminhoResumo = Join-Path $pastaExecucao "resumo-baseline-02a.txt"

$dadosEstruturados | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $caminhoJson -Encoding UTF8

$resumoTexto = @"
RELATORIO INICIAL - ETAPA 02A (PARTE 1 - SOMENTE LEITURA)
Data/Hora: $(Get-Date -Format "dd/MM/yyyy HH:mm:ss")

1. APARELHO
   Serial:         $alvoSerial
   Fabricante:     $fabricante
   Modelo:         $modelo ($nomeComerc / $codinome)
   SoC:            $socModelo
   S25 Ultra?:     $ehS25Ultra

2. TELA E SISTEMA
   Resolucao:      $resolucaoTexto
   Densidade:      $densidadeTexto
   Taxa de tela:   $taxaAtual
   Android:        $androidRelease (API $androidSdk | Patch: $patchSeguranca)
   PAGE_SIZE:      $pageSize bytes
   WebView:        $webviewVersao
   App instalado:  $appVersao

3. BATERIA
   Nivel:          $batNivel ($batStatus)
   Alimentacao:    $fonteEnergia
   Temperatura:    $batTempC
   Tensao:         $batTensaoMv

4. MEMORIA, CPU E TERMICA
   RAM Total:      $memTotalMb
   RAM Disponivel: $memDispMb
   PSS do App:     $appPssMb
   CPU Nucleos:    $nucleosCpu
   Carga CPU:      $($cpuCargaLinha.Trim())
   Freq. CPU:      $freqsResumo
   ThermalStatus:  $thermalStatus

5. ARQUIVOS GERADOS
   Resumo:         $caminhoResumo
   JSON:           $caminhoJson
   Brutos:         $pastaBrutos
"@

Set-Content -LiteralPath $caminhoResumo -Value $resumoTexto -Encoding UTF8

Escrever-Titulo "COLETA CONCLUIDA COM SUCESSO"
Write-Host "Resumo salvo em: $caminhoResumo" -ForegroundColor Green
Write-Host "JSON salvo em:   $caminhoJson" -ForegroundColor Green
Write-Host ""
Write-Host "Proximo passo sugerido: confira se a resolucao esta em QHD+ (3120x1440) e 120 Hz" -ForegroundColor White
Write-Host "antes de executar os cenarios B1 a B8 de docs/simulador-vulkan/07-BENCHMARKS.md." -ForegroundColor White
exit 0
