// Gerado por modelagem/vasos/motor.py. Nao editar.
// Q*: quadro em mm (x0, x1, z0, z1). U*, C*: canto e tamanho em fracao da cor e do campo-guia.
const vec4 Q_SEP = vec4(-100.000000, 92.000000, -6.000000, 270.000000), U_SEP = vec4(0.322430, 0.006897, 0.336449, 0.713793);
const vec4 Q_ACU = vec4(-72.000000, 72.000000, -24.000000, 336.000000), U_ACU = vec4(0.668224, 0.006897, 0.252336, 0.931034);
const vec4 Q_TAN = vec4(-146.000000, 118.000000, -6.000000, 566.000000), U_TAN = vec4(0.004673, 0.006897, 0.308411, 0.986207);
const vec4 Q_BOIA = vec4(-51.166667, 47.166667, 38.833333, 117.166667), U_BOIA = vec4(0.322430, 0.734483, 0.172313, 0.202586);
const vec4 Q_AGULHA = vec4(24.166667, 31.833333, 39.500000, 57.666667), U_AGULHA = vec4(0.504089, 0.734483, 0.013435, 0.046983);
const vec4 Q_MALHA = vec4(-18.166667, 18.166667, 148.500000, 261.000000), U_MALHA = vec4(0.929907, 0.006897, 0.063668, 0.290948);
const vec4 C_SEP = vec4(0.000000, 0.000000, 1.000000, 0.298701);
const vec4 C_ACU = vec4(0.000000, 0.299784, 0.750000, 0.389610);
const vec4 C_TAN = vec4(0.000000, 0.690476, 0.687500, 0.309524);
const float PX_VASO = 6.0, PX_TAN = 4.0;  // pixels por milimetro
