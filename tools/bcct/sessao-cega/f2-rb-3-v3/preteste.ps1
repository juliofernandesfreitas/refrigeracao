# Pre-teste operacional. Confere o pacote, o ambiente e o isolamento. NAO abre a tarefa: nao ha aqui nenhum codigo para isso.
# Uso: preteste.ps1 [-Projeto PASTA_DO_PROJETO]
param([string]$Projeto = '')
. (Join-Path $PSScriptRoot 'comum.ps1')
Anotar 'preteste-inicio' $null
$a = Preparar $Projeto $false ''
if (@(Conversas).Count -and -not (Test-Path -LiteralPath $arquivoDaSessao)) { Parar 7 'o pre-teste deixou uma conversa gravada' }
Anotar 'preteste-fim' ([pscustomobject]@{ aprovado = $true; api_simulada = [bool]$a.simulada })
Write-Host 'PRE-TESTE APROVADO. A tarefa nao foi aberta.' -ForegroundColor Green
exit 0
