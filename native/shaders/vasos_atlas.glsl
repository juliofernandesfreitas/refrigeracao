// Gerado por modelagem/vasos/motor.py. Nao editar.
// Q*: quadro em mm (x0, x1, z0, z1). U*, C*: canto e tamanho em fracao da cor e do campo-guia.
const vec4 Q_SEP = vec4(-100.000000, 92.000000, -6.000000, 270.000000), U_SEP = vec4(0.006849, 0.343750, 0.493151, 0.497596);
const vec4 Q_ACU = vec4(-72.000000, 72.000000, -24.000000, 336.000000), U_ACU = vec4(0.513699, 0.343750, 0.369863, 0.649038);
const vec4 Q_RES = vec4(-24.000000, 552.000000, -16.000000, 258.000000), U_RES = vec4(0.006849, 0.004808, 0.986301, 0.329327);
const vec4 Q_BOIA = vec4(-51.166667, 47.166667, 38.833333, 117.166667), U_BOIA = vec4(0.006849, 0.850962, 0.252568, 0.141226);
const vec4 Q_AGULHA = vec4(24.166667, 31.833333, 39.500000, 57.666667), U_AGULHA = vec4(0.273116, 0.850962, 0.019692, 0.032752);
const vec4 Q_MALHA = vec4(-18.166667, 18.166667, 148.500000, 261.000000), U_MALHA = vec4(0.897260, 0.343750, 0.093322, 0.202825);
const vec4 C_SEP = vec4(0.000000, 0.000000, 0.666667, 0.356129);
const vec4 C_ACU = vec4(0.000000, 0.357419, 0.500000, 0.464516);
const vec4 C_RES = vec4(0.000000, 0.823226, 1.000000, 0.176774);
const float PX_VASO = 6.0, PX_RES = 4.0;  // pixels por milimetro
