// Gerado por modelagem/linha_liquido/motor.py. Nao editar.
// Vistas: canto e tamanho em fracao da textura.
const vec4 FF = vec4(0.0050505, 0.0084034, 0.4463384, 0.3151261);
const vec4 FM = vec4(0.0050505, 0.3403361, 0.4463384, 0.3151261);
const vec4 FC = vec4(0.0050505, 0.6722689, 0.4463384, 0.3151261);
const vec4 VT = vec4(0.4614899, 0.0084034, 0.5303030, 0.2205882);
const vec4 VB = vec4(0.4614899, 0.2457983, 0.5303030, 0.2205882);
const vec4 VC = vec4(0.4614899, 0.4831933, 0.5303030, 0.1985294);
const vec4 ET = vec4(0.4614899, 0.6985294, 0.1616162, 0.2689076);
const vec4 CF = vec4(0.0000000, 0.0107527, 0.9964664, 0.3225806);
const vec4 CV = vec4(0.0000000, 0.3548387, 0.8480565, 0.2903226);
const vec4 CT = vec4(0.0000000, 0.6666667, 0.8480565, 0.3225806);
const float FILTRO_PX = 10.0, VISOR_PX = 14.0;  // pixels por milimetro
// Tempo de transito ilustrativo de cada peca, em milimetros de tubo equivalente.
const float TAU_FILTRO = 547.458, TAU_VISOR = 125.843, TAU_TOPO = 126.238;
