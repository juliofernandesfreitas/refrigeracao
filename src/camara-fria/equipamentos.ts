/**
 * Equipamento do simulador da câmara fria: evaporadora pelo número de ventiladores e motor pelo HP.
 * Números transcritos de catálogos enviados pelo Júlio em 2027-01-01. Não é regra da BCCT: só a tela 3D usa.
 * Fontes, faixas e o que é aproximado: docs/camara-fria-3d.md.
 */

/** Interpola numa tabela de x crescente. Fora dela, usa a ponta. */
export function interpolar(xs: readonly number[], ys: readonly number[], x: number): number {
  if (x <= xs[0]) return ys[0];
  for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return ys[i - 1] + ((x - xs[i - 1]) / (xs[i] - xs[i - 1])) * (ys[i] - ys[i - 1]);
  return ys[ys.length - 1];
}

// ── Motor e condensadora ──
/** [HP, 1 se semi-hermético, evaporações °C, condensações °C, capacidade em kcal/h por condensação e evaporação]. R-404A. 0 = fora da tabela. */
export type Motor = readonly [number, number, readonly number[], readonly number[], readonly (readonly number[])[]];
/** Média temperatura. */
export const MOTORES_MEDIA: readonly Motor[] = [
  [0.2, 0, [-15, -10, -6.7, -5, 0], [43], [[266, 348, 430, 482, 600]]],
  [0.25, 0, [-15, -10, -6.7, -5, 0], [43], [[372, 469, 538, 574, 645]]],
  [0.33, 0, [-15, -10, -6.7, -5, 0], [43], [[412, 565, 633, 644, 764]]],
  [0.5, 0, [-15, -10, -6.7, -5, 0], [43], [[546, 688, 818, 854, 972]]],
  [0.75, 0, [-15, -10, -6.7, -5, 0], [43], [[689, 844, 957, 1053, 1232]]],
  [1.25, 0, [-15, -10, -6.7, -5, 0], [43], [[1047, 1380, 1635, 1782, 2050]]],
  [1.5, 0, [-30, -25, -20, -15, -10, -5, 0, 5, 10], [35, 45, 55], [[570, 963, 1442, 2016, 2698, 3499, 4432, 5508, 6740], [303, 644, 1054, 1546, 2132, 2824, 3634, 4572, 5652], [0, 334, 660, 1056, 1531, 2097, 2767, 3551, 4463]]],
  [2, 0, [-30, -25, -20, -15, -10, -5, 0, 5, 10], [35, 45, 55], [[998, 1448, 2002, 2676, 3478, 4448, 5578, 6892, 8405], [706, 1100, 1579, 2162, 2861, 3694, 4678, 5826, 7156], [0, 710, 1089, 1553, 2117, 2795, 3606, 4564, 5685]]],
  [2.5, 0, [-30, -25, -20, -15, -10, -5, 0, 5, 10], [35, 45, 55], [[1458, 2039, 2733, 3560, 4533, 5669, 6984, 8493, 10213], [1067, 1578, 2185, 2902, 3745, 4730, 5873, 7190, 8697], [0, 1084, 1580, 2167, 2859, 3673, 4624, 5728, 7002]]],
  [2.75, 0, [-30, -25, -20, -15, -10, -5, 0, 5, 10], [35, 45, 55], [[1543, 2169, 2942, 3885, 5019, 6366, 7948, 9788, 11906], [1163, 1705, 2358, 3144, 4085, 5203, 6521, 8056, 9839], [0, 1204, 1740, 2373, 3126, 4017, 5073, 6311, 7757]]],
  [3, 0, [-30, -25, -20, -15, -10, -5, 0, 5, 10], [35, 45, 55], [[1732, 2493, 3422, 4545, 5884, 7464, 9310, 11446, 13897], [1207, 1856, 2641, 3587, 4715, 6051, 7621, 9447, 11554], [0, 1239, 1872, 2632, 3543, 4628, 5913, 7422, 9179]]],
  [3.5, 0, [-30, -25, -20, -15, -10, -5, 0, 5, 10], [35, 45, 55], [[1997, 2865, 3920, 5190, 6698, 8474, 10542, 12930, 15663], [1431, 2166, 3053, 4117, 5386, 6885, 8640, 10678, 13027], [0, 1500, 2207, 3057, 4073, 5285, 6717, 8397, 10348]]],
  [4, 0, [-30, -25, -20, -15, -10, -5, 0, 5, 10], [35, 45, 55], [[2329, 3242, 4378, 5771, 7455, 9465, 11834, 14599, 17793], [1373, 2161, 3127, 4306, 5732, 7438, 9457, 11825, 14574], [0, 1290, 2028, 2935, 4042, 5381, 6988, 8894, 11132]]],
  [4.5, 0, [-30, -25, -20, -15, -10, -5, 0, 5, 10], [35, 45, 55], [[2824, 3880, 5178, 6753, 8640, 10872, 13485, 16515, 19995], [1737, 2655, 3769, 5111, 6717, 8618, 10852, 13451, 16450], [0, 1640, 2504, 3549, 4807, 6312, 8096, 10194, 12639]]],
  [5, 0, [-30, -25, -20, -15, -10, -5, 0, 5, 10], [35, 45, 55], [[3095, 4316, 5791, 7549, 9622, 12040, 14836, 18041, 21686], [1905, 2980, 4259, 5773, 7550, 9624, 12022, 14778, 17922], [0, 1836, 2849, 4048, 5460, 7116, 9045, 11278, 13846]]],
  [5.5, 0, [-30, -25, -20, -15, -10, -5, 0, 5, 10], [35, 45, 55], [[3655, 5012, 6643, 8581, 10859, 13508, 16564, 20059, 24025], [2330, 3531, 4953, 6631, 8594, 10878, 13513, 16531, 19967], [0, 2205, 3345, 4687, 6262, 8102, 10238, 12702, 15526]]],
  [6, 0, [-30, -25, -20, -15, -10, -5, 0, 5, 10], [35, 45, 55], [[4314, 5781, 7549, 9654, 12133, 15023, 18362, 22188, 26537], [2831, 4130, 5676, 7501, 9644, 12140, 15028, 18342, 22121], [0, 2646, 3887, 5352, 7077, 9098, 11450, 14168, 17289]]],
  [7, 0, [-30, -25, -20, -15, -10, -5, 0, 5, 10], [35, 45, 55], [[4908, 6560, 8539, 10886, 13637, 16832, 20509, 24706, 29463], [3317, 4780, 6510, 8544, 10919, 13674, 16844, 20470, 24589], [0, 3138, 4527, 6158, 8066, 10288, 12860, 15819, 19203]]],
  [7.5, 1, [-45, -40, -35, -30, -25, -20, -15, -10, -5, 0], [30, 40, 50], [[2548, 3749, 5212, 6979, 9093, 11593, 14519, 17913, 21816, 26269], [1747, 2820, 4093, 5607, 7402, 9520, 12002, 14889, 18219, 22037], [0, 1945, 3033, 4300, 5784, 7528, 9572, 11956, 14722, 17911]]],
  [9, 0, [-30, -25, -20, -15, -10, -5, 0, 5, 10], [35, 45, 55], [[4847, 6898, 9370, 12326, 15824, 19925, 24688, 30173, 36441], [3256, 4990, 7069, 9551, 12495, 15963, 20013, 24706, 30101], [0, 3182, 4832, 6806, 9163, 11963, 15266, 19132, 23620]]],
  [10, 0, [-30, -25, -20, -15, -10, -5, 0, 5, 10], [35, 45, 55], [[7026, 9498, 12453, 15963, 20097, 24924, 30516, 36942, 44274], [5008, 7131, 9656, 12652, 16189, 20336, 25165, 30745, 37147], [0, 4781, 6813, 9232, 12111, 15516, 19520, 24190, 29600]]],
  [12, 0, [-30, -25, -20, -15, -10, -5, 0, 5, 10], [35, 45, 55], [[8501, 11337, 14744, 18805, 23606, 29227, 35756, 43276, 51871], [6196, 8624, 11528, 14988, 19089, 23915, 29551, 36080, 43588], [0, 5905, 8228, 11012, 14340, 18296, 22963, 28427, 34770]]],
  [13, 0, [-30, -25, -20, -15, -10, -5, 0, 5, 10], [35, 45, 55], [[9398, 12470, 16157, 20550, 25739, 31818, 38876, 47005, 56299], [6878, 9490, 12612, 16334, 20747, 25941, 32008, 39040, 47128], [0, 6588, 9097, 12101, 15688, 19951, 24979, 30866, 37700]]],
  [15, 1, [-45, -40, -35, -30, -25, -20, -15, -10, -5, 0], [30, 40, 50], [[5176, 7592, 10404, 13758, 17627, 22270, 27601, 33878, 41101, 49355], [3706, 5907, 8401, 11350, 14703, 18659, 23302, 28719, 34996, 42218], [0, 4248, 6389, 8856, 11694, 14961, 18831, 23388, 28719, 34910]]],
  [20, 1, [-45, -40, -35, -30, -25, -20, -15, -10, -5, 0], [30, 40, 50], [[5718, 8495, 11780, 15649, 20206, 25623, 31900, 39209, 47635, 57352], [3964, 6475, 9372, 12726, 16681, 21238, 26655, 33018, 40327, 48839], [0, 4514, 6965, 9802, 13070, 16939, 21410, 26741, 32932, 40069]]],
];
/** Baixa temperatura. */
export const MOTORES_BAIXA: readonly Motor[] = [
  [0.33, 0, [-30, -25, -23.3, -20, -15, -10], [43], [[280, 374, 411, 478, 602, 757]]],
  [0.5, 0, [-30, -25, -23.3, -20, -15, -10], [43], [[331, 441, 478, 582, 741, 851]]],
  [0.75, 0, [-30, -25, -23.3, -20, -15, -10], [43], [[384, 462, 545, 620, 900, 1150]]],
  [1, 0, [-30, -25, -23.3, -20, -15, -10], [43], [[685, 982, 1090, 1150, 1490, 1900]]],
  [1.25, 0, [-30, -25, -23.3, -20, -15, -10], [43], [[888, 1164, 1242, 1372, 1713, 2013]]],
  [1.5, 0, [-45, -40, -35, -30, -25, -20, -15, -10], [35, 45, 55], [[387, 679, 1178, 1660, 2227, 2898, 3664, 4549], [198, 430, 731, 1273, 1754, 2313, 2958, 3707], [0, 0, 439, 714, 1058, 1720, 2245, 2847]]],
  [2, 0, [-45, -40, -35, -30, -25, -20, -15, -10], [35, 45, 55], [[826, 1178, 1840, 2460, 3234, 4171, 5315, 6682], [800, 826, 1178, 1892, 2511, 3277, 4214, 5341], [0, 0, 800, 1135, 1574, 2511, 3259, 4171]]],
  [3, 0, [-45, -40, -35, -30, -25, -20, -15, -10], [35, 45, 55], [[791, 1402, 2442, 3431, 4601, 5968, 7551, 9357], [0, 765, 1402, 2546, 3578, 4782, 6183, 7783], [0, 0, 697, 1316, 2090, 3560, 4756, 6140]]],
  [4, 0, [-45, -40, -35, -30, -25, -20, -15, -10], [35, 45, 55], [[903, 1548, 2692, 3818, 5177, 6803, 8720, 10948], [0, 1066, 1754, 3036, 4180, 5538, 7129, 8996], [0, 0, 1092, 1746, 2554, 4171, 5435, 6932]]],
  [5, 0, [-45, -40, -35, -30, -25, -20, -15, -10], [35, 45, 55], [[1324, 2176, 3646, 5022, 6648, 8548, 10750, 13261], [0, 1453, 2339, 3973, 5384, 7026, 8927, 11111], [0, 0, 1488, 2331, 3380, 5452, 7043, 8875]]],
  [6, 1, [-50, -45, -40, -35, -30, -25, -20], [30, 40, 50], [[2682, 3797, 5222, 6975, 9076, 11542, 14394], [1999, 2975, 4206, 5711, 7507, 9616, 12054], [1238, 2098, 3159, 4438, 5954, 7727, 9777]]],
  [8, 0, [-45, -40, -35, -30, -25, -20, -15, -10], [35, 45, 55], [[2313, 3560, 5814, 7921, 10458, 13485, 17045, 21190], [1256, 2279, 3595, 6123, 8359, 11042, 14216, 17940], [0, 0, 2073, 3354, 4997, 8299, 11017, 14233]]],
  [10, 0, [-45, -40, -35, -30, -25, -20, -15, -10], [35, 45, 55], [[2829, 4653, 7955, 11163, 15041, 19634, 24992, 31184], [1815, 3208, 5022, 8540, 11644, 15342, 19694, 24751], [0, 0, 3311, 4971, 7078, 11378, 14732, 18662]]],
  [12, 1, [-50, -45, -40, -35, -30, -25, -20], [30, 40, 50], [[4715, 6875, 9481, 12587, 16249, 20520, 25455], [3483, 5368, 7622, 10300, 13454, 17140, 21413], [2423, 4026, 5919, 8158, 10798, 13892, 17494]]],
];

const KCAL_H_EM_W = 4186.8 / 3600;
/** Capacidade (W) do motor nesta evaporação e condensação. */
export const capacidadeMotor = ([, , te, tc, cap]: Motor, evap: number, cond: number) => interpolar(tc, cap.map((l) => interpolar(te, l, evap)), cond) * KCAL_H_EM_W;

export interface MotorEscolhido { hp: number; semi: boolean; qtd: number; cap: number; falta: boolean }
/** O menor HP da tabela que atende `w` watts; se nenhum atende sozinho, divide em até 4 unidades iguais. */
export function escolherMotor(w: number, evap: number, cond: number, baixa: boolean): MotorEscolhido {
  const lista = baixa ? MOTORES_BAIXA : MOTORES_MEDIA;
  for (let qtd = 1; qtd <= 4; qtd++) for (const mo of lista) {
    const cap = capacidadeMotor(mo, evap, cond);
    if (qtd * cap >= w) return { hp: mo[0], semi: mo[1] === 1, qtd, cap, falta: false };
  }
  const ultimo = lista[lista.length - 1];
  return { hp: ultimo[0], semi: ultimo[1] === 1, qtd: 4, cap: capacidadeMotor(ultimo, evap, cond), falta: true };
}
/** HP que dá para escolher à mão. */
export const SERIE_HP = [...new Set([...MOTORES_MEDIA, ...MOTORES_BAIXA].map((x) => x[0]))].sort((a, b) => a - b);

// ── Evaporadora ──
const TE_PEQUENA = [-35, -30, -25, -20, -15, -10, -5, 0, 5], TE_GRANDE = [-25, -20, -15, -10, -5, 0, 5, 10];
/** Baixo perfil: ventiladores e capacidade em W (R-22, DT 6 K) de −35 a 5 °C, de 5 em 5. */
const PEQUENAS: readonly (readonly [number, readonly number[]])[] = [
  [1, [1100, 1143, 1180, 1217, 1252, 1287, 1326, 1431, 1493]], [1, [1379, 1432, 1479, 1525, 1569, 1612, 1662, 1794, 1871]], [2, [1569, 1631, 1683, 1736, 1786, 1836, 1892, 2042, 2130]],
  [2, [2199, 2285, 2358, 2432, 2502, 2572, 2651, 2861, 2984]], [2, [2692, 2797, 2888, 2978, 3064, 3149, 3246, 3503, 3654]], [3, [3297, 3425, 3536, 3647, 3751, 3856, 3975, 4289, 4474]],
  [3, [4025, 4182, 4317, 4452, 4580, 4708, 4852, 5236, 5462]], [4, [4396, 4567, 4715, 4862, 5002, 5142, 5300, 5719, 5965]], [4, [5381, 5591, 5771, 5952, 6123, 6294, 6487, 7001, 7302]],
  [5, [6737, 7000, 7226, 7452, 7666, 7881, 8123, 8766, 9143]], [6, [8054, 8368, 8638, 8909, 9165, 9421, 9710, 10479, 10930]], [7, [9417, 9784, 10100, 10416, 10716, 11015, 11354, 12252, 12779]], [8, [10791, 11212, 11574, 11936, 12279, 12622, 13010, 14039, 14644]],
];
/** Correção da tabela de R-22 para R-404A, do mesmo catálogo. */
const FATOR_404A = 0.983;
/** Ventilador de 450 mm: ventiladores e capacidade em kcal/h (R-404A) de −25 a 10 °C, de 5 em 5. */
const GRANDES: readonly (readonly [number, readonly number[]])[] = [
  [1, [6425, 6581, 6813, 7218, 7751, 8337, 8916, 9470]], [1, [8405, 8559, 9046, 9623, 10314, 11090, 11954, 12783]], [2, [12775, 13110, 13924, 14821, 15939, 17154, 18431, 19694]],
  [2, [16426, 17327, 18531, 20017, 21467, 23164, 25182, 27255]], [3, [18748, 19630, 21015, 22592, 24285, 26201, 28299, 30438]],
];
/** O catálogo manda dividir por 1,55 para DT de 8 K; daí para outros DT, proporção. */
const DIVISOR_DT8 = 1.55;
const COMP_GRANDE = [1.035, 1.84, 2.64];
/** Comprimento (m) da evaporadora: 'v3' = 3 ventiladores pequenos, 'g2' = 2 grandes. */
export const comprimentoEvap = (tipo: string) => (tipo[0] === 'g' ? COMP_GRANDE[+tipo[1] - 1] : 0.669 + 0.3615 * (+tipo[1] - 1));

export interface EvaporadoraEscolhida { tipo: string; qtd: number; cap: number; falta: boolean }
/** Menor conjunto que atende `w` watts e cabe em `parede` metros, com 0,35 m entre uma e outra. Ventilador grande só quando o pequeno não cabe. */
export function escolherEvaporadora(w: number, evap: number, dt: number, parede: number): EvaporadoraEscolhida {
  const linhas = [
    PEQUENAS.map(([n, l]) => ({ tipo: 'v' + n, cap: interpolar(TE_PEQUENA, l, evap) * FATOR_404A * (dt / 6) })),
    GRANDES.map(([n, l]) => ({ tipo: 'g' + n, cap: (interpolar(TE_GRANDE, l, evap) * KCAL_H_EM_W / DIVISOR_DT8) * (dt / 8) })),
  ];
  let maior: EvaporadoraEscolhida = { tipo: 'v1', qtd: 1, cap: linhas[0][0].cap, falta: true };
  for (const linha of linhas) for (let qtd = 1; qtd <= 4; qtd++) for (const { tipo, cap } of linha) {
    if (qtd * comprimentoEvap(tipo) + (qtd - 1) * 0.35 > parede + 1e-6) continue;
    if (qtd * cap >= w) return { tipo, qtd, cap, falta: false };
    if (qtd * cap > maior.cap * maior.qtd) maior = { tipo, qtd, cap, falta: true };
  }
  return maior;
}

// ── Válvula de expansão ──
const TE_VALVULA = [-40, -35, -30, -10, 0], TC_VALVULA = [25, 35, 45, 55];
/**
 * Válvula pequena, R-404A: [orifício, capacidade nominal em kW, capacidade por condensação e evaporação].
 * A nominal (evaporação 4,4 °C, condensação 38 °C) é do catálogo de 11/2020. A tabela por temperatura é de uma edição anterior, com outra
 * nominal: dela só entra a proporção entre a condição de trabalho e a nominal.
 */
const ORIFICIOS: readonly (readonly [string, number, readonly (readonly number[])[]])[] = [
  ['0X', 0.64, [[0.33, 0.35, 0.37, 0.42, 0.41], [0.32, 0.34, 0.36, 0.42, 0.43], [0.29, 0.31, 0.33, 0.4, 0.42], [0.26, 0.28, 0.3, 0.37, 0.39]]],
  ['00', 1.3, [[0.61, 0.66, 0.7, 0.85, 0.88], [0.59, 0.64, 0.69, 0.86, 0.92], [0.55, 0.6, 0.64, 0.83, 0.9], [0.48, 0.53, 0.57, 0.75, 0.82]]],
  ['01', 2.6, [[0.96, 1.1, 1.2, 1.8, 2.1], [0.92, 1.1, 1.2, 1.8, 2.2], [0.85, 0.98, 1.1, 1.8, 2.1], [0.74, 0.86, 1.0, 1.7, 2.0]]],
  ['02', 3.7, [[1.3, 1.5, 1.7, 2.6, 3.0], [1.2, 1.4, 1.7, 2.7, 3.2], [1.1, 1.3, 1.5, 2.6, 3.2], [0.82, 1.0, 1.3, 2.4, 2.9]]],
  ['03', 6.3, [[2.4, 2.7, 3.1, 4.7, 5.4], [2.2, 2.6, 3.0, 4.8, 5.7], [1.9, 2.3, 2.7, 4.6, 5.7], [1.5, 1.8, 2.2, 4.2, 5.3]]],
  ['04', 9.9, [[3.5, 4.0, 4.6, 7.0, 8.0], [3.3, 3.9, 4.5, 7.1, 8.5], [3.0, 3.5, 4.1, 6.9, 8.4], [2.4, 2.9, 3.5, 6.3, 7.8]]],
  ['05', 13.0, [[4.5, 5.1, 5.8, 8.9, 10.2], [4.3, 4.9, 5.6, 9.0, 10.7], [3.8, 4.4, 5.2, 8.7, 10.6], [3.0, 3.7, 4.4, 7.9, 9.9]]],
  ['06', 15.5, [[5.5, 6.2, 7.1, 10.8, 12.4], [5.2, 6.0, 6.9, 11.0, 13.1], [4.7, 5.5, 6.4, 10.6, 12.9], [3.8, 4.6, 5.4, 9.7, 12.1]]],
];
/** Válvula de corpo maior, sempre com equalização externa: [orifício, nominal em kW]. Sem tabela por temperatura: usa a proporção do orifício 06. */
const ORIFICIOS_GRANDES: readonly (readonly [string, number])[] = [['02', 19], ['03', 25], ['04', 35], ['05', 49], ['06', 63], ['07', 81]];
/** Capacidade (kW) da edição com temperaturas. De −10 a 0 °C segue em linha reta até a nominal, que fica um pouco acima do real (lado seguro). */
function tabelaValvula(linhas: readonly (readonly number[])[], evap: number, cond: number) {
  return interpolar(TC_VALVULA, linhas.map((l) => (evap > 0 ? l[4] + ((l[4] - l[3]) / 10) * evap : interpolar(TE_VALVULA, l, evap))), cond);
}
const TE_NOMINAL = 4.4, TC_NOMINAL = 38;
const proporcao = (linhas: readonly (readonly number[])[], evap: number, cond: number) => tabelaValvula(linhas, evap, cond) / tabelaValvula(linhas, TE_NOMINAL, TC_NOMINAL);

export interface ValvulaEscolhida { orificio: string; grande: boolean; cap: number; falta: boolean }
/** A tabela por temperatura é arredondada a dois algarismos: até 3% de falta conta como igual. */
const ARREDONDAMENTO = 0.97;
/** O menor orifício que atende `w` watts (a capacidade de uma evaporadora) nesta evaporação e condensação. */
export function escolherValvula(w: number, evap: number, cond: number): ValvulaEscolhida {
  const opcoes = [
    ...ORIFICIOS.map(([orificio, nominal, linhas]) => ({ orificio, grande: false, cap: nominal * 1000 * proporcao(linhas, evap, cond) })),
    ...ORIFICIOS_GRANDES.map(([orificio, nominal]) => ({ orificio, grande: true, cap: nominal * 1000 * proporcao(ORIFICIOS[ORIFICIOS.length - 1][2], evap, cond) })),
  ];
  const serve = opcoes.find((x) => x.cap >= w * ARREDONDAMENTO);
  return { ...(serve ?? opcoes[opcoes.length - 1]), falta: !serve };
}

export type Distribuidor = 'auto' | 'sem' | 'com';
/**
 * Tem distribuidor de líquido? Com ele, o fabricante da válvula manda usar sempre equalização externa.
 * Os catálogos das evaporadoras não dizem: no automático, 1 ventilador pequeno parte sem distribuidor e as demais partem com. É ponto de partida, a confirmar na peça.
 */
export const temDistribuidor = (tipo: string, escolha: Distribuidor) => (escolha === 'auto' ? tipo !== 'v1' : escolha === 'com');
