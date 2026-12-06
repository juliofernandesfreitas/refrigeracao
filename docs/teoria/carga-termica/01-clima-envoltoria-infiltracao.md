# Carga térmica de câmara fria e adega · Parte 1: clima, envoltória, piso e infiltração

- **Ficha de origem:** [F-002](../fichas/F-002-carga-termica-clima-envoltoria-infiltracao.md) (Bloco 4 de 6, enviado pelo Júlio em 2026-12-06)
- **Situação:** especificação, **sem código ainda**. Nada aqui entra no app antes da aprovação do Júlio (regra de ouro do [README](../README.md)).
- **Escopo desta parte:** equação mestre, unidades, clima de projeto, estados internos, psicrometria, transmissão (Q₁) com piso e infiltração (Q₂). Produto, cargas internas e degelo (Q₃ a Q₅) entram nos próximos blocos.

## 1. Equação mestre e unidades

```
Q_24h = Q1 (transmissão) + Q2 (infiltração) + Q3 (produto, respiração, embalagem)
      + Q4 (cargas internas) + Q5 (degelo, só se a abordagem for explícita)        [kJ/24 h]

Q̇_req [kW] = Q_24h · (1 + FS) / (3 600 · t_op)
```

- Base interna do módulo: **kJ/24 h** para energia diária, **W** para potência por superfície e **kW** para potência requerida. As outras unidades só aparecem na tela.
- `t_op` = horas de operação do equipamento por dia (h). `FS` = fator de segurança (fração: 0,10 = 10 %). Os valores padrão dos dois ficam para o bloco de fechamento.
- Passagem de W para kJ/24 h: `Q [kJ/24 h] = 86,4 · q [W]` (86 400 s ÷ 1 000).

### Conversões (fatores exatos no código, arredondados só na tela)

| De | Para | Fator no código | Como foi enviado |
|---|---|---|---|
| 1 W | kcal/h | 3,6 / 4,1868 = 0,859845 | 0,8598 |
| 1 W | BTU/h | 3,6 / 1,055056 = 3,412142 | 3,4121 |
| 1 W | kJ/h | 3,6 | 3,6 |
| 1 kcal/h | W | 1,163 | 1,1630 |
| 1 TR | BTU/h | 12 000 | 12 000 |
| 1 TR | kW | 12 000 / 3 412,142 = 3,516853 | 3,5169 |
| 1 TR | kcal/h | 3 023,95 | 3 023,95 |
| 1 kW | TR | 0,284345 | 0,2843 |
| 1 HP | W | 745,6999 | 745,7 |

(Calorias e BTU da tabela internacional, IT.)

## 2. Clima de projeto

- Usar sempre a condição de **verão 0,4 %** (ASHRAE, a mesma base da NBR 16401-1), nunca a média anual.
- Cada superfície usa a temperatura real do seu lado de fora: ar externo, corredor, antecâmara, outra câmara, solo ou subpiso aquecido.
- Com TBS e **TBUmc** (bulbo úmido médio coincidente) mais a altitude, a função psicrométrica (seção 4) calcula W, h, ρ, UR e T_orv. A tabela guarda só as entradas; os demais valores ficam como referência para teste.

### Catálogo inicial (ASHRAE 2009, verão 0,4 %)

| Cidade | Altitude (m) | TBS (°C) | TBUmc (°C) | Referência enviada | Recalculado (seção 4) |
|---|---|---|---|---|---|
| Belo Horizonte (MG) | 785 | 33,0 | 20,7 | UR 34,0 %, W 11,8 g/kg, h 63,3, T_orv 15,1, ρ 1,042 | UR 34,0, W 11,76, h 63,33, T_orv 15,1, ρ 1,042 |
| Recife (PE) | 19 | 34,0 | 27,1 | h 85,0, T_orv 24,8 | h 85,32, T_orv 24,8 |
| Cuiabá (MT) | 187 | 38,0 | 22,9 | h 68,2 | h 68,32 |
| São Paulo (SP) | 803 | 32,1 | 20,4 | h 62,4, ρ 1,043 | h 62,33, ρ 1,043 |
| Brasília (DF) | 1 061 | 32,1 | 17,9 | h 54,7, ρ 1,013 | h 54,66, ρ 1,013 |
| Curitiba (PR) | 908 | 30,9 | 20,3 | h 62,6, ρ 1,034 | h 62,55, ρ 1,034 |
| Rio de Janeiro (RJ) | 3 | 34,1 | 25,1 | h 76,3, T_orv 21,8 | h 76,34, T_orv 21,7 |
| Manaus (AM) | 84 | 34,7 | 25,9 | h 80,4, T_orv 22,9 | h 80,31, T_orv 22,8 |

h em kJ/kg de ar seco, W em g/kg de ar seco, ρ em kg/m³, temperaturas em °C. A maior diferença está em Recife: 0,32 kJ/kg (0,4 %).

- **A completar:** catálogo das 20 capitais e cidades (as 12 que faltam virão do Júlio, com TBS, TBUmc e altitude da mesma fonte). Ver [pendências](../pendencias.md).
- **Entrada manual:** TBS + (UR **ou** TBU) + altitude. Com GPS, sugerir a cidade mais próxima do catálogo, mas deixar trocar.

### Estados internos de referência (nível do mar)

| Preset | t (°C) | UR (%) | W (g/kg) | h (kJ/kg) | ρ (kg/m³) | Recalculado (W / h / ρ) |
|---|---|---|---|---|---|---|
| Adega, serviço de tintos | +16 | 60 | 6,76 | 33,19 | 1,216 | 6,77 / 33,23 / 1,216 |
| Adega, guarda | +13 | 65 | 6,02 | 28,29 | 1,229 | 6,03 / 28,31 / 1,229 |
| Adega, brancos | +8 | 65 | 4,30 | 18,88 | 1,252 | 4,31 / 18,89 / 1,252 |
| Resfriados | +4 | 85 | 4,27 | 14,73 | 1,270 | 4,27 / 14,74 / 1,270 |
| Resfriados | 0 | 90 | 3,39 | 8,49 | 1,290 | 3,39 / 8,49 / 1,290 |
| Congelados | −18 | 90 | 0,69 | −16,41 | 1,383 | 0,69 / −16,40 / 1,383 |
| Ultracongelados | −25 | 90 | 0,35 | −24,29 | 1,422 | 0,35 / −24,29 / 1,422 |
| Túnel | −35 | 90 | 0,12 | −34,91 | 1,482 | 0,12 / −34,91 / 1,482 |

No app, o estado interno também é recalculado com a altitude da obra; esta tabela vale só ao nível do mar.

## 3. Tipos de dados (TypeScript)

Local previsto: `src/core/cargaTermica/` (código) e `src/data/` (catálogos JSON). Os nomes seguem o resto do app: português, sem acento.

### 3.1 Unidades

```ts
/** Fatores exatos. Arredondar só na exibição. */
export const CONV = {
  kcalhPorW: 3.6 / 4.1868,         // 0,859845
  btuhPorW: 3.6 / 1.055056,        // 3,412142
  kJhPorW: 3.6,
  wPorKcalh: 4.1868 / 3.6,         // 1,163
  wPorTR: 12000 * 1.055056 / 3.6,  // 3 516,853
  wPorHP: 745.6999,
  kJ24hPorW: 86.4,
} as const;

export type UnidadePotencia = 'W' | 'kW' | 'kcal/h' | 'BTU/h' | 'TR' | 'HP';
```

### 3.2 Psicrometria

```ts
export type EntradaUmidade =
  | { tipo: 'UR'; urPct: number }    // 0 < UR ≤ 100
  | { tipo: 'TBU'; tbuC: number }    // TBU ≤ TBS
  | { tipo: 'TORV'; torvC: number }; // T_orv ≤ TBS

export interface EntradaPsicrometrica {
  tbsC: number;
  umidade: EntradaUmidade;
  /** Usa pressaoAtmosferica() de src/core/unidades.ts. Ignorada se pressaoKPa vier. */
  altitudeM?: number;
  pressaoKPa?: number;
}

export interface EstadoAr {
  tbsC: number;
  pKPa: number;           // pressão atmosférica usada
  pwsKPa: number;         // pressão de saturação em TBS (sobre gelo se TBS < 0 °C)
  pwKPa: number;          // pressão parcial do vapor
  urPct: number;
  wKgKg: number;          // umidade absoluta, kg de vapor por kg de ar seco
  hKJkg: number;          // entalpia, kJ por kg de ar seco
  rhoKgM3: number;        // massa de ar úmido por m³ (a ρ das tabelas do Bloco 4)
  vM3kg: number;          // volume específico, m³ por kg de ar seco
  torvC: number;          // ponto de orvalho (ponto de geada quando abaixo de 0 °C)
  tbuC: number;           // bulbo úmido termodinâmico
  geada: boolean;         // true quando torvC < 0 (o valor é ponto de geada)
}

export function estadoAr(e: EntradaPsicrometrica): EstadoAr;
```

### 3.3 Clima e estados internos

```ts
export type UF = 'AC' | 'AL' | 'AM' | 'AP' | 'BA' | 'CE' | 'DF' | 'ES' | 'GO' | 'MA' | 'MG' | 'MS' | 'MT'
  | 'PA' | 'PB' | 'PE' | 'PI' | 'PR' | 'RJ' | 'RN' | 'RO' | 'RR' | 'RS' | 'SC' | 'SE' | 'SP' | 'TO';

/** Uma linha de src/data/clima-ashrae-2009.json */
export interface CidadeClima {
  id: string;                         // 'belo-horizonte-mg'
  cidade: string;
  uf: UF;
  altitudeM: number;
  latitude?: number;                  // para sugerir a cidade pelo GPS
  longitude?: number;
  fonte: 'ASHRAE 2009 0,4%';
  verao04: { tbsC: number; tbumcC: number };
  /** Valores enviados, só para conferência em teste; o app recalcula. */
  referencia?: Partial<{ urPct: number; wGkg: number; hKJkg: number; torvC: number; rhoKgM3: number }>;
}

export type ClimaProjeto =
  | { origem: 'catalogo'; cidadeId: string }
  | { origem: 'manual'; tbsC: number; umidade: EntradaUmidade; altitudeM: number };

export type PresetInterno =
  | 'adega-servico-tinto' | 'adega-guarda' | 'adega-brancos'
  | 'resfriados-4' | 'resfriados-0'
  | 'congelados' | 'ultracongelados' | 'tunel';

export interface EstadoInterno {
  preset?: PresetInterno;   // sem preset = valores digitados
  tC: number;
  urPct: number;
}
```

### 3.4 Envoltória e piso

```ts
export type MaterialId =
  | 'PIR' | 'PUR' | 'XPS' | 'EPS' | 'LA_ROCHA'
  | 'CONCRETO' | 'ARGAMASSA' | 'TIJOLO_CERAMICO' | 'DRYWALL' | 'MADEIRA' | 'VIDRO';

/** Uma linha de src/data/materiais-envoltoria.json */
export interface Material {
  id: MaterialId;
  nome: string;
  lambdaProjeto: number;               // W/(m·K)
  faixa?: [number, number];
  lambdaEnvelhecido?: number;          // PIR: 0,027
  isolante: boolean;
}

export interface Camada {
  materialId: MaterialId;
  espessuraM: number;
  lambdaWmK?: number;                  // substitui o de projeto (dado do fabricante)
}

/** Resistências superficiais da NBR 15220-2 (m²·K/W). */
export type ResistenciaSuperficial =
  | 'parede-externa'     // Rsi 0,13 + Rse 0,04
  | 'divisoria-interna'  // 0,13 + 0,13
  | 'teto-descendente'   // Rsi 0,17 + Rse 0,04
  | 'piso-ascendente';   // Rsi 0,10 + Rse 0 (proposto, a confirmar; ver pendências)

export type CorSuperficie = 'clara' | 'media' | 'escura';
export type Orientacao = 'N' | 'L' | 'O' | 'S';

/** O que está do outro lado da superfície. */
export type LadoExterno =
  | { tipo: 'externo-sol'; orientacao: Orientacao | 'telhado'; cor: CorSuperficie; deltaSolarManualK?: number }
  | { tipo: 'externo-sombra' }                          // usa a TBS de projeto e Δt solar 0
  | { tipo: 'ambiente'; nome: string; tC: number }      // corredor, antecâmara, outra câmara
  | { tipo: 'solo' }                                    // só para câmara > 0 °C: t = TBUmc externa
  | { tipo: 'subpiso-aquecido'; tC: number; sistema: SistemaAnticongelamento }; // câmara < 0 °C

export type SistemaAnticongelamento =
  | { tipo: 'glicol' }
  | { tipo: 'cabos'; wPorM2: number }                   // 8 a 15 W/m²
  | { tipo: 'dutos-ar'; diametroMm: number }            // 75 a 200 mm
  | { tipo: 'piso-elevado-ventilado' };

export type Construcao =
  | { tipo: 'camadas'; camadas: Camada[]; resistencia: ResistenciaSuperficial }
  | { tipo: 'u-manual'; uWm2K: number };                // painel com U do fabricante

export interface Superficie {
  id: string;
  nome: string;                                         // 'Parede norte'
  elemento: 'parede' | 'teto' | 'piso' | 'porta';
  areaM2: number;                                       // área livre (descontar portas)
  construcao: Construcao;
  ladoExterno: LadoExterno;
  pontesTermicas: boolean;                              // true: U × 1,15
}

export interface ResultadoSuperficie {
  id: string;
  uWm2K: number;                                        // já com o fator de pontes térmicas
  teC: number;                                          // temperatura do lado de fora
  deltaSolarK: number;
  qW: number;                                           // U · A · (te − ti + Δt_solar)
  q24hKJ: number;                                       // 86,4 · qW
}
```

### 3.5 Infiltração

```ts
export type UsoCamara = 'normal' | 'intenso' | 'longa-estocagem'; // F_uso 1,0 / 2,0 / 0,6

export type ProtecaoPorta =
  | 'nenhuma'              // 1 − Ef = 1,00
  | 'cortina-pvc'          // 0,30 a 0,50 (conservador 0,60)
  | 'cortina-ar'           // 0,40 a 0,50
  | 'cortina-ar-aquecida'  // 0,30
  | 'porta-rapida'         // 0,10 a 0,20
  | 'antecamara-cortina';  // 0,15

export interface Porta {
  id: string;
  larguraM: number;
  alturaM: number;
  /** Ar do lado quente da porta: externo de projeto ou um ambiente (corredor, antecâmara). */
  ladoQuente: { tipo: 'externo' } | { tipo: 'ambiente'; tC: number; urPct: number };
  passagensDia: number;              // P
  tempoPassagemS: number;            // θp, 10 a 20 s
  minutosAbertaDia: number;          // θo (porta parada aberta: carga, limpeza)
  protecao: ProtecaoPorta;
  fatorResidualManual?: number;      // substitui o (1 − Ef) da tabela
  dfManual?: number;                 // substitui o Df automático
}

export type Infiltracao =
  | { metodo: 'trocas-ar'; uso: UsoCamara; nManual?: number }   // Método 1
  | { metodo: 'portas'; portas: Porta[]; horasPorDia?: number }; // Método 2 (θd, padrão 24)

export interface ResultadoInfiltracao {
  metodo: 'trocas-ar' | 'portas';
  qMediaKW: number;
  q24hKJ: number;
  detalhe:
    | { n: number; fUso: number; volumeM3: number; deltaHTotalKJkg: number; fusaoGeada: boolean }
    | { portas: { id: string; qAbertaKW: number; fm: number; dt: number; df: number; fatorResidual: number; qMediaKW: number }[] };
}
```

### 3.6 Projeto da câmara e avisos

```ts
export interface ProjetoCamara {
  nome: string;
  clima: ClimaProjeto;
  interno: EstadoInterno;
  dimensoesInternasM: { comprimento: number; largura: number; altura: number }; // V_i
  superficies: Superficie[];
  infiltracao: Infiltracao;
  fatorSeguranca: number;   // FS (fração)
  horasOperacao: number;    // t_op (h/dia)
  // Q3, Q4 e Q5: próximos blocos
}

export type CodigoAviso =
  | 'U_ACIMA_META_CONGELADOS'     // ti < 0 °C e U > 0,18 W/(m²·K)
  | 'PISO_SEM_ANTICONGELAMENTO'   // ti < 0 °C com piso em 'solo' (bloqueia o cálculo)
  | 'SUBPISO_ABAIXO_MINIMO'       // subpiso aquecido < 1,4 °C (bloqueia); fora de 5 a 13 °C (aviso)
  | 'SOLO_MAIS_FRIO_QUE_CAMARA'   // te do piso < ti: o piso perde calor (adega)
  | 'VOLUME_ABAIXO_TABELA'        // V < 5,7 m³ no Método 1
  | 'VOLUME_ACIMA_TABELA'         // V > 8 495 m³ no Método 1
  | 'BARREIRA_VAPOR'              // lembrete: face quente, classe I (obrigatória em congelados)
  | 'ESTADO_FORA_FAIXA';          // UR > 100 %, TBU > TBS etc.

export interface Aviso { codigo: CodigoAviso; nivel: 'info' | 'alerta' | 'bloqueio'; texto: string; superficieId?: string }
```

## 4. Função psicrométrica `estadoAr`

Equações do ASHRAE Handbook Fundamentals (2009/2017), cap. 1, com a mesma pressão atmosférica pela altitude que o app já usa.

1. **Pressão:** `P = 101,325 · (1 − 2,25577·10⁻⁵ · z)^5,25588` kPa (`pressaoAtmosferica()` em `src/core/unidades.ts`).
2. **Pressão de saturação (Hyland-Wexler),** com T = t + 273,15 K e resultado em Pa:
   - Sobre gelo (−100 a 0 °C): `ln pws = C1/T + C2 + C3·T + C4·T² + C5·T³ + C6·T⁴ + C7·ln T`, com C1 = −5,6745359·10³, C2 = 6,3925247, C3 = −9,6778430·10⁻³, C4 = 6,2215701·10⁻⁷, C5 = 2,0747825·10⁻⁹, C6 = −9,4840240·10⁻¹³, C7 = 4,1635019.
   - Sobre água (0 a 200 °C): `ln pws = C8/T + C9 + C10·T + C11·T² + C12·T³ + C13·ln T`, com C8 = −5,8002206·10³, C9 = 1,3914993, C10 = −4,8640239·10⁻², C11 = 4,1764768·10⁻⁵, C12 = −1,4452093·10⁻⁸, C13 = 6,5459673.
   - UR abaixo de 0 °C é relativa ao gelo. Foi assim que os estados de −18, −25 e −35 °C enviados bateram.
3. **Umidade absoluta:**
   - Por UR: `pw = UR · pws(TBS)`; `W = 0,621945 · pw / (P − pw)`.
   - Por TBU (t* = TBU, Ws* = W de saturação em t*):
     - t* ≥ 0: `W = [(2501 − 2,326 t*)·Ws* − 1,006 (t − t*)] / (2501 + 1,86 t − 4,186 t*)`
     - t* < 0: `W = [(2830 − 0,24 t*)·Ws* − 1,006 (t − t*)] / (2830 + 1,86 t − 2,1 t*)`
   - Por T_orv: `pw = pws(T_orv)`, depois a mesma fórmula de W.
4. **Entalpia:** `h = 1,006 t + W (2501 + 1,86 t)` kJ/kg de ar seco.
5. **Densidade:** `v = 0,287042 (t + 273,15)(1 + 1,607858 W) / P` m³/kg de ar seco; `ρ = (1 + W) / v` kg/m³.
6. **Ponto de orvalho:** inverter `pws(T_orv) = pw` por bisseção entre −80 e TBS (precisão 0,01 K). Abaixo de 0 °C o resultado é o ponto de geada (`geada = true`).
7. **TBU a partir de UR:** bisseção em t* entre T_orv e TBS até o W da fórmula do item 3 igualar o W calculado.
8. **Validação de entrada:** TBS entre −50 e +60 °C; altitude entre −100 e 3 000 m; UR entre 0 e 100 %; TBU ≤ TBS. Fora disso, aviso `ESTADO_FORA_FAIXA` e nenhum cálculo.

Conferência feita em 2026-12-06 com uma implementação de referência em Python: os 9 estados internos e as 8 cidades acima batem com os valores enviados dentro de 0,05 g/kg em W, 0,4 kJ/kg em h, 0,001 kg/m³ em ρ e 0,1 K em T_orv. Os casos ficam em `tests/fixtures/carga-termica/psicrometria-estados.json`.

## 5. Transmissão (Q₁)

Para cada superfície j:

```
U_j = f_pt / [ R_si + Σ (x_k / λ_k) + R_se ]          f_pt = 1,15 com pontes térmicas, senão 1
q_1j [W] = U_j · A_j · (t_e,j − t_i + Δt_solar,j)
Q_1j [kJ/24 h] = 86,4 · q_1j
Q_1 = Σ Q_1j
```

### Resistências superficiais (NBR 15220-2, m²·K/W)

| Caso | R_si | R_se |
|---|---|---|
| Parede externa (fluxo horizontal) | 0,13 | 0,04 |
| Divisória interna (corredor, antecâmara, outra câmara) | 0,13 | 0,13 |
| Teto (fluxo descendente) | 0,17 | 0,04 |
| Piso (fluxo ascendente, solo encostado) | 0,10 | 0 (proposto, a confirmar) |

### Condutividade de projeto λ (W/(m·K))

| Material | λ projeto | Faixa |
|---|---|---|
| PIR | 0,021 | 0,018–0,024; envelhecido 0,027 |
| PUR | 0,023 | 0,022–0,026 |
| XPS | 0,032 | 0,028–0,036 |
| EPS | 0,036 | 0,032–0,044 |
| Lã de rocha | 0,040 | — |
| Concreto | 1,75 | — |
| Argamassa | 1,15 | — |
| Tijolo cerâmico | 0,80 | 0,70–0,90 (valor de projeto = meio da faixa, a confirmar) |
| Drywall | 0,35 | — |
| Madeira | 0,15 | — |
| Vidro comum | 1,00 | — |

Meta em congelados: **U ≤ 0,18 W/(m²·K)**. Acima disso, aviso `U_ACIMA_META_CONGELADOS` (não bloqueia).

### Acréscimo solar Δt_solar (K), Hemisfério Sul

| Cor | Leste | Norte | Oeste | Sul | Telhado plano |
|---|---|---|---|---|---|
| Clara | 2 a 3 | 1 a 2 | 2 a 3 | 0 | 5 |
| Média | 4 | 3 | 4 | 0 | 8 a 9 |
| Escura | 5 | 3 | 5 | 0 | 11 |

- Proposta: onde há faixa, o padrão é o **valor de cima** (lado seguro) e o técnico pode trocar (`deltaSolarManualK`).
- Só vale para `externo-sol`. Superfícies em sombra, divisórias, solo e subpiso usam 0.

### Barreira de vapor

Sempre na **face quente** (externa). Classe I (ASTM E96, ≤ 0,1 perm): obrigatória em congelados, recomendada em resfriados e adegas. O app não calcula nada com isso; só mostra o lembrete `BARREIRA_VAPOR`.

### Piso e congelamento do solo (frost heave)

| Câmara | t_e do piso | Δt_solar | Regra |
|---|---|---|---|
| t_i ≥ 0 °C (resfriados, adegas) | TBUmc externa (18 a 27 °C no Brasil) | 0 | `ladoExterno: { tipo: 'solo' }` |
| t_i < 0 °C sobre solo | Temperatura mantida pelo aquecimento do subpiso (5 a 13 °C) | 0 | Exige `subpiso-aquecido`: glicol, cabos de 8 a 15 W/m², dutos de ar Ø 75 a 200 mm ou piso elevado ventilado |

- Câmara abaixo de 0 °C com piso em `solo` → `PISO_SEM_ANTICONGELAMENTO`, **bloqueia** o cálculo e explica o risco de o solo congelar e levantar o piso.
- Subpiso abaixo de 1,4 °C → bloqueio. Entre 1,4 e 5 °C ou acima de 13 °C → aviso.
- Se t_e do piso < t_i (ex.: adega a 16 °C e TBUmc de 15 °C), o piso perde calor: aviso `SOLO_MAIS_FRIO_QUE_CAMARA`. Ainda falta decidir se o q negativo entra na soma (ver pendências).

## 6. Infiltração (Q₂)

### Método 1: trocas de ar por volume (Heatcraft/ASHRAE)

Para câmara sem perfil de tráfego conhecido.

```
q2 [kW] = V_i · N · F_uso · ρ_r · Δh_total / 86 400
t_i ≥ 0 °C:  Δh_total = h_e − h_r
t_i < 0 °C:  Δh_total = (h_e − h_r) + 334 · (W_e − W_r)      (W em kg/kg; 334 kJ/kg = fusão da geada)
F_uso: normal 1,0 · intenso 2,0 · longa estocagem 0,6
```

V_i = volume interno (m³); ρ_r e h_r = ar da câmara; h_e e W_e = ar de projeto do lado de fora da porta.

| V (m³) | N acima de 0 °C | N abaixo de 0 °C |
|---|---|---|
| 5,7 | 44,0 | 33,5 |
| 8,5 | 34,5 | 26,2 |
| 14,2 | 26,0 | 20,0 |
| 22,7 | 20,0 | 15,3 |
| 28,3 | 17,5 | 13,5 |
| 42,5 | 14,0 | 11,0 |
| 56,6 | 12,0 | 9,3 |
| 85,0 | 9,5 | 7,4 |
| 141,6 | 7,2 | 5,6 |
| 283,2 | 4,9 | 3,8 |
| 566,3 | 3,5 | 2,6 |
| 1 415,8 | 2,0 | 1,6 |
| 2 831,7 | 1,4 | 1,1 |
| 8 495,0 | 1,0 | 0,85 |

N em trocas por 24 h.

- **Entre pontos:** interpolação log-log (`ln N` linear em `ln V`), porque N cai de forma aproximadamente potencial com V.
- **V < 5,7 m³:** não extrapolar. Aviso `VOLUME_ABAIXO_TABELA` e o técnico escolhe entre o Método 2 e um N digitado (`nManual`). Proposta: sem escolha, não calcula.
- **V > 8 495 m³:** aviso `VOLUME_ACIMA_TABELA` e uso do último valor da tabela. Proposta, a confirmar.
- Coluna "abaixo de 0 °C" quando t_i < 0 °C.

### Método 2: portas com tráfego conhecido (Gosney & Olama 1975; ASHRAE Refrigeration, cap. 24)

Para cada porta:

```
A   = L · H                                                     (m²)
F_m = [ 2 / (1 + (ρ_r/ρ_i)^(1/3)) ]^1,5
q_aberta [kW] = 0,221 · A · (h_i − h_r) · ρ_r · (1 − ρ_i/ρ_r)^0,5 · (g · H)^0,5 · F_m      (g = 9,81 m/s²)
D_t = (P · θp + 60 · θo) / (3 600 · θd)                          (θp em s, θo em min, θd em h, padrão 24)
D_f = 0,8 se |t_e − t_i| > 11 K; 1,1 se ≤ 11 K
q_media [kW] = q_aberta · D_t · D_f · (1 − E_f)
Q_2 [kJ/24 h] = 86 400 · Σ q_media
```

Índice **i** = ar quente que entra (do lado de fora da porta); índice **r** = ar da câmara.

| Proteção | Fator residual (1 − E_f) | Padrão proposto |
|---|---|---|
| Nenhuma | 1,00 | 1,00 |
| Cortina de tiras de PVC | 0,30 a 0,50 (conservador 0,60) | 0,60 |
| Cortina de ar | 0,40 a 0,50 | 0,50 |
| Cortina de ar aquecida | 0,30 | 0,30 |
| Porta rápida | 0,10 a 0,20 | 0,20 |
| Antecâmara + cortina | 0,15 | 0,15 |

Padrão proposto = lado seguro da faixa; editável em `fatorResidualManual`.

### Caso de validação (fixture)

Porta de 1,2 × 2,2 m, freezer a −18 °C/90 % e corredor a 32 °C/60 %, 60 passagens de 15 s por dia, porta nunca parada aberta. Arquivo: `tests/fixtures/carga-termica/gosney-olama-porta.json`.

| Grandeza | Enviado | Recalculado |
|---|---|---|
| ρ_i / ρ_r (kg/m³) | 1,145 / 1,383 | 1,144 / 1,383 (pela seção 4) |
| h_i / h_r (kJ/kg) | 78,3 / −16,4 | 78,37 / −16,40 (pela seção 4) |
| F_m | 0,9531 | 0,95318 |
| D_t | 0,01042 | 0,0104167 |
| q porta aberta | 140,43 kW | 140,37 kW (−0,04 %) |
| Média 24 h sem proteção | 1,170 kW | 1,1697 kW |
| Média 24 h, E_f = 60 % | 0,468 kW | 0,4679 kW |
| Média 24 h, E_f = 80 % | 0,234 kW | 0,2339 kW |

O teste usa as entradas exatamente como enviadas (ρ, h e F_m já dados) e aceita 0,1 % de diferença no q com a porta aberta e 0,5 % nas médias.

## 7. Testes previstos (quando houver código)

| Teste | Confere |
|---|---|
| `carga-psicrometria.test.ts` | Estados de `psicrometria-estados.json` (W, h, ρ, T_orv dentro da tolerância); gelo abaixo de 0 °C; UR → TBU → UR volta ao mesmo valor |
| `carga-unidades.test.ts` | 1 TR = 3,516853 kW = 12 000 BTU/h; 1 W → 86,4 kJ/24 h |
| `carga-transmissao.test.ts` | Painel PIR 100 mm de parede externa: U = 1/(0,13 + 0,1/0,021 + 0,04) = 0,2028 W/(m²·K), 0,2332 com +15 %; Δt solar por cor e orientação; bloqueio de piso sem anticongelamento |
| `carga-infiltracao.test.ts` | `gosney-olama-porta.json`; N interpolado (log-log) nos pontos da tabela e entre eles; termo de 334 · ΔW só abaixo de 0 °C; aviso para V < 5,7 m³ |
