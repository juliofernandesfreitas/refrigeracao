# 28 — VET, bulbo, equalização, acumulador, separador, reservatório e solenoide

**Situação (2026-12-26):** entrega inicial pedida pelo proprietário: inventário, lacunas, dependências científicas e plano. **Nada foi desenhado nem programado.** App, motor Vulkan, Canvas 2D, compressor e BCCT não mudaram.

## 1. Pedido e regras desta frente

Reformular os sete conjuntos com funcionamento de verdade, nas etapas A1 (pesquisa), A2 (concepção), A3 (propostas gráficas), B (gráfico), C (movimento), D (física) e E (integração e validação).

1. **Só o Vulkan muda.** Dito pelo proprietário em 2026-12-26: "a modificação é para ser alterada só no Vulkan, no Canvas 2D não". Consequências no código em §5.
2. **BCCT só para leitura.** Fórmula, faixa ou limite novo exige ficha com fonte e aprovação dele.
3. **Nada inventado.** Número sem fonte fica "a confirmar". Cada medida leva a origem: F fabricante, M medida no CAD, C calculada, I inferida do corte, E estimada, P proposta.
4. **Cada movimento declara o nível:** ilustrativo, cinemático, físico simplificado ou quantitativo validado ([`15`](./15-MODELO-TECNICO.md)).
5. **Sem peça decorativa:** o que se move responde a um estado. Sem APK, merge ou 3D sem autorização.

## 2. Inventário

Os arquivos de fabricante estão na biblioteca técnica privada do proprietário. **Nenhum CAD, figura ou logotipo deles entra no repositório.**

| Conjunto | O que há | O que dá para fazer com isso |
|---|---|---|
| **VET** Danfoss TE2 | Fichas AI241486443133en-001404 e AI556829249127en-000101; peças AI069186413399en-000801 (p. 1, corte); guia AN234186441562en-000502; CAD externo | Exterior medido; interior redesenhado a partir do corte |
| **Bulbo e equalização** | Os mesmos da VET; [`F-001`](../teoria/fichas/F-001-expansao-vet-orificio.md) (instalação) | Posição, montagem e ligação das pressões |
| **Acumulador** | Sanhua série P (corte e tabela de medidas); Frigomec FAS; Rotamil p. 9; RVS; patentes US5471854A e US5689880A (só princípio) | Tubo em U, furo de óleo, tela e furo de equilíbrio com medidas de fabricante |
| **Separador** Danfoss OUB | Ficha AI213886423775en-000801 (p. 2, corte com peças numeradas); CAD externo e desenho dimensional do OUB 1 | Exterior medido; boia, agulha e concentrador redesenhados a partir do corte |
| **Reservatório** | Frigomec verticais, Rotamil p. 10 a 13, Henry, RVS 510D, Copeland AE102 | Corpo e volumes; pescador só como princípio |
| **Solenoide** Danfoss EVR | Ficha [AI249086497583en-001401](https://assets.danfoss.com/documents/latest/527514/AI249086497583en-001401.pdf) (2025.09): princípio de funcionamento, cortes com peças e materiais (p. 24 e 25) e medidas (p. 28 e 29); página do produto 032L1212; guia AF371473195263en-010703 | Exterior com medidas de fabricante; interior redesenhado a partir do corte |

**Ferramentas:** CadQuery 2.8.0 com OCCT e Blender 4.5.10 (GTX 1050 Ti) na estação do proprietário; motor Vulkan em computador (lavapipe) e Chromium no ambiente em nuvem. O modelo do que fazer está pronto: [`27`](./27-VISOR-E-FILTRO.md) e `modelagem/linha_liquido/`.

### 2.1 Dados confirmados

| Peça | Dado | Fonte |
|---|---|---|
| TE2 **068Z3445** | R404A/R507A; −40 a +10 °C; equalização **externa**, 1/4 pol. de solda; entrada 3/8 pol. flare, saída 1/2 pol. solda, em ângulo; capilar 1500 mm; superaquecimento estático 4 K, ajustável; 34 bar | Página do produto, Danfoss Design Center, 2026-12-26 |
| TE2, família | Capacidade nominal com abertura (OS) de 6 K, a 4,4 / 38 / 37 °C (evaporação / condensação / líquido); bulbo até 100 °C montado | Ficha AI241486443133en-001404 |
| OUB 1 (040B0010) | 0,52 l, óleo 0,1 l; retorno de 1/4 pol. ou 6 mm; 28 bar; 3,5 kW em R404A | Ficha AI213886423775en-000801 |
| OUB 4 | 2,46 l, óleo 0,5 l; 12,8 kW em R404A | Idem |
| EVR 6 (032L1212) | Normalmente fechada; orifício 6 mm; Kv 1,0 m³/h; **ΔP mínimo 0,03 bar**; ΔP máximo 38 bar (bobina 10 W CA) e 28 bar (20 W CC); 45,2 bar; −40 a 105 °C | Página do produto, Danfoss Design Center, 2026-12-26 |
| EVR 2 e 3 | **Ação direta**, normalmente fechada: a armadura abre a passagem inteira; ΔP mínimo **0 bar** | Ficha AI249086497583en-001401 |
| EVR 4 a 22 | **Pilotada**, com diafragma: a armadura abre só o piloto, alivia a pressão acima do diafragma e o ΔP o levanta; ΔP mínimo **0,03 bar**. Ao desligar, os furos de equalização igualam a pressão e o diafragma fecha | Idem |
| EVR 25 a 40 | Pilotada com pistão; ΔP mínimo 0,2 bar | Idem |
| Sanhua ACM-P00101-063 | L 320, D 101,6 mm; tubo 19,2 mm; furo de óleo 1,4 mm com tela de 60 malhas | Catálogo da série P |

A TE2 068Z3445 combina com a câmara fria do app (R-404A, equalização externa).

### 2.2 O que os CAD trazem

Abertos no OCCT: o da TE2 (76,7 × 86,4 × 90,3 mm) e o do OUB 1 (101 × 176,3 × 117,1 mm) têm **um único sólido cada**, sem peças internas separadas. Servem para medir por fora; o interior será geometria própria, com origem I, E ou P. O arquivo da TE2 se identifica como `068-9332`, e não 068Z3445: conferir as medidas com a ficha antes de usar.

### 2.3 O que já existe no código

- **Modelo técnico** (`src/modelo-tecnico/montagem.ts`): os sete já têm identificador e ligação. O óleo volta ao compressor por linha própria; a equalização já é **tomada de pressão**, não tubo com vazão; o capilar já leva o **fluido do bulbo**, separado do refrigerante. Faltam as peças internas, exceto diafragma, mola, agulha, sede e orifício da VET.
- **Tela em escala:** tem tanque, solenoide, VET, bulbo e equalização. **Não tem acumulador nem separador**, porque só a câmara fria de resfriados abre em escala e ela não usa os dois. Eles aparecem em outros equipamentos, como o túnel de congelamento, no desenho antigo.
- **Abertura da VET:** hoje é um valor por cenário (`aberturaVET`), sem equilíbrio de forças.
- **Bulbo:** está desenhado num trecho **em pé** da sucção; a regra em uso pede trecho **horizontal**.

## 3. Lacunas

| # | Lacuna | Efeito | Como resolver |
|---|---|---|---|
| L1 | CAD do EVR; o corte e as medidas externas já foram encontrados (§2) | Não trava a A2: as medidas internas saem do corte | Declarar como inferidas, ou CAD por código na loja da Danfoss |
| L2 | Rigidez da mola, área do diafragma, curso e curva da carga do bulbo da TE2: não encontrados | A VET não pode ser quantitativa | Sentido e equilíbrio qualitativos, com a hipótese declarada |
| L3 | Constante de tempo do bulbo | Atraso só ilustrativo | Fonte ou medição |
| L4 | Eficiência do separador e níveis em que a boia abre e fecha | Ciclo de óleo só cinemático | Fonte ou medição |
| L5 | CAD do acumulador; CAD e corte com medidas internas do reservatório | Interior estimado, sobretudo o pescador | Medidas de catálogo e proposta declarada |
| L6 | Carga de refrigerante do sistema em escala | Níveis de tanque e acumulador sem quilogramas | Nível relativo |
| L7 | Capacidade do sistema em escala para escolher o separador | O OUB 1 parece pequeno para o compressor de referência; condições nominais a comparar | Conferir antes da A2; o OUB 4 é o candidato |
| L8 | Autorização de uso de nomes e desenhos dos fabricantes | Necessária antes de distribuir | Geometria própria, sem logotipo |

**Não conferido nesta entrega:** um dos dois índices da biblioteca do proprietário não foi lido por inteiro (acesso recusado pela proteção automática da sessão).

## 4. Dependências científicas

Não foi encontrada na BCCT ficha para nenhum destes mecanismos. **As etapas A2 a C não dependem delas; a D depende.** Cada ficha precisa de fonte e aprovação do proprietário.

| Ficha a propor | Usada em | Motor que a receberá |
|---|---|---|
| Equilíbrio de forças da VET (bulbo × equalização e mola) | VET | Mecânica e termodinâmica |
| Troca de calor e atraso do bulbo | Bulbo | Transferência de calor, métodos numéricos |
| Perda de pressão no evaporador e efeito na equalização | Equalização | Mecânica dos fluidos |
| Separação por gravidade e retorno de óleo pelo furo | Acumulador | Mecânica dos fluidos |
| Separação, nível de óleo, boia e retorno | Separador | Mecânica dos fluidos |
| Balanço de massa entre reservatório e circuito | Reservatório | Termodinâmica, métodos numéricos |
| Força magnética, mola e ΔP | Solenoide | Mecânica |

A BCCT já fornece fase e título ao longo do caminho e os sete cenários. A geometria computacional entra pela metodologia do [`20`](./20-METODOLOGIA-GEOMETRICA.md): volumes, superfícies de troca, portas e trajetos com identificador estável. **Nenhum motor científico está sendo criado aqui.**

## 5. Como fica só no Vulkan

A tela em escala usa arquivos comuns aos dois desenhos: `arranjoEscala.ts`, `conteudoEscala.ts`, `medidas.ts` e parte de `canvas/`. Mudá-los mudaria o Canvas 2D. Por isso:

- **Não se editam** `src/ui/simulador/canvas/` nem o que o Canvas usa em `escala/`.
- **Arranjo próprio do Vulkan** em `src/ui/simulador/native/`: parte do comum e troca só o necessário (bulbo em trecho horizontal, peças novas).
- **Vale também para o visor e o filtro:** o [`27`](./27-VISOR-E-FILTRO.md) §9.1 previa mudar `arranjoEscala.ts`; o trecho deitado entrou pelo arranjo próprio, já existente em `src/ui/simulador/native/arranjoVulkan.ts` ([`27`](./27-VISOR-E-FILTRO.md) §11).
- **Mecanismos** em módulos novos de `src/mecanismos/`, como funções do estado, fora da interface.
- **Modelo técnico:** só acréscimos, sem renomear identificador. O Canvas não pode mudar de aparência, e isso será conferido por comparação de imagens.
- **APK antigo** ignora o que não conhece; o desenho novo exige APK novo, com autorização.

## 6. Modelos-base propostos

| Conjunto | Proposta | Motivo |
|---|---|---|
| VET, bulbo e equalização | TE2 068Z3445 | Mesmo fluido e equalização da câmara fria; corte disponível |
| Solenoide | EVR 6 (pilotada) e EVR 3 (ação direta), para mostrar a diferença | As duas têm corte e medidas na mesma ficha |
| Reservatório | O tanque horizontal de 17 l já em escala; no Vulkan, a saída já é por tubo pescador ([`27`](./27-VISOR-E-FILTRO.md) §11) | Mantém a unidade de referência ([`26`](./26-REAVALIACAO-GRAFICA.md)) |
| Acumulador | Sanhua série P, tamanho a definir | Única fonte com medidas internas |
| Separador | OUB 4, com os detalhes do corte da ficha | OUB 1 parece pequeno; confirmar em L7 |

## 7. Plano

Uma entrega por vez. Em cada uma, a prévia vem antes do motor.

| Ordem | Entrega | Por quê |
|---|---|---|
| **1** | VET + bulbo + equalização, um só mecanismo | Melhor documentada; é o centro do pedido |
| **2** | Solenoide | Prepara o pump-down; documentação suficiente |
| **3** | Reservatório | Nível reage à solenoide fechada; junto do trecho deitado do visor e do filtro |
| **4** | Acumulador | Pede equipamento em escala que o use |
| **5** | Separador e retorno de óleo | Idem; liga ao compressor sem mudar o desenho dele |

**Decisão do proprietário (2026-12-26):** separador, acumulador e reservatório entram na **câmara fria**, porque é o que ele encontra em campo, com opção no menu para ligar e desligar. Não haverá segunda montagem em escala. Estas três peças passam na frente da solenoide. O perfil da BCCT não muda: a escolha é só do desenho.

| Etapa | Pronta quando |
|---|---|
| A1 | Fontes conferidas e lacunas fechadas ou declaradas |
| A2 | Sólidos válidos, sem interferência, medidas externas conferidas, origem em cada parâmetro |
| A3 | Propostas em prévia interativa e escolha do proprietário |
| B | Peças identificáveis, corte e transparência na prévia aprovada |
| C | Movimento como função do estado, contínuo durante toque e zoom, com testes de sentido |
| D | Ficha aprovada, implementada e testada; sem ficha, o nível continua ilustrativo ou cinemático |
| E | No motor Vulkan; Canvas igual ao de antes; testes aprovados; medição no S25 Ultra |

**Provas de funcionamento (C):**

- **VET:** bulbo mais quente abre; pressão de equalização maior ou mola mais apertada fecha.
- **Equalização:** nenhuma partícula circulando; só a pressão muda.
- **Solenoide:** sem energia, fecha; a pilotada só abre por completo com ΔP suficiente (0,03 bar na EVR 6; na EVR 3, de ação direta, 0 bar).
- **Reservatório:** com a solenoide fechada e o compressor ligado, o nível sobe; a saída puxa líquido enquanto o pescador estiver coberto.
- **Acumulador:** o líquido fica no fundo, o vapor sai pelo alto do U e o óleo volta pelo furo.
- **Separador:** o óleo acumula, a boia abre a agulha, o óleo volta e a agulha fecha.

**120 FPS no S25 Ultra** é meta, não resultado: só a medição no aparelho confirma.

## 8. Verificação e próximo passo

**Verificado:** fichas principais lidas; dois CAD abertos no OCCT; páginas da TE2 068Z3445 e da EVR 6 e ficha do EVR consultadas; código lido na branch.
**Não verificado:** medidas internas, licenças, desempenho e qualquer comportamento em tela.

**Autorização (2026-12-26):** o proprietário respondeu "Pode ser" à entrega 1 em prévia, com os modelos-base do §6. A2 e A3 da VET, do bulbo e da equalização estão no [`29`](./29-VALVULA-DE-EXPANSAO.md).

**Autorização (2026-12-26):** "Pode", à proposta B da entrega 1 no motor, só na branch. Feita ([`29`](./29-VALVULA-DE-EXPANSAO.md) §8).

**Entregas do separador, do acumulador e do reservatório (2026-12-26):** no motor, com publicação autorizada ([`30`](./30-SEPARADOR-ACUMULADOR-RESERVATORIO.md)).

**Próximo passo:** solenoide, com prévia pronta ([`31`](./31-SOLENOIDE.md)); falta a escolha do proprietário. A etapa D segue sem autorização.
