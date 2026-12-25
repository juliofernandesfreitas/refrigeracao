/** Ícones de traço, desenhados à mão (sem biblioteca, para funcionar sem internet). */
const CAMINHOS = {
  diagnostico: <><circle cx="12" cy="13" r="8" /><path d="M12 13l4-4" /><path d="M9 3h6" /></>,
  tabela: <><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M4 10h16M10 4v16" /></>,
  estatica: <><path d="M12 3v12" /><circle cx="12" cy="18" r="3" /></>,
  engrenagem: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-2.8 1.17V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-2.9-1.08l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 3.09 14H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.27 7.2l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 10 3.09V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 2.9 1.18l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 20.91 10H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></>,
  ajustes: <><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></>,
  local: <><circle cx="12" cy="10" r="3" /><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" /></>,
  abaixo: <path d="M6 9l6 6 6-6" />,
  acima: <path d="M6 15l6-6 6 6" />,
  agenda: <><rect x="4" y="5" width="16" height="16" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /><path d="M8 14h3M8 17.5h6" /></>,
  direita: <path d="M9 6l6 6-6 6" />,
  esquerda: <path d="M15 6l-6 6 6 6" />,
  raio: <path d="M13 2L4 14h7l-1 8 9-12h-7z" />,
  sol: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5" /></>,
  ok: <path d="M5 12l5 5 9-10" />,
  alerta: <><path d="M12 8v5" /><path d="M12 17h.01" /><circle cx="12" cy="12" r="9" /></>,
  camera: <><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
  galeria: <><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="10" r="1.5" /><path d="M21 16l-5-5-8 8" /></>,
  ia: <><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z" /><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" /></>,
  historico: <><path d="M3.5 12a8.5 8.5 0 1 0 2.5-6" /><path d="M3 4v4.5h4.5" /><path d="M12 7.5V12l3 2" /></>,
  mais: <><circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" /></>,
  atualizar: <><path d="M20 12a8 8 0 1 1-2.3-5.7" /><path d="M20 4v5h-5" /></>,
  dados: <><path d="M12 4v11" /><path d="M7.5 10.5L12 15l4.5-4.5" /><path d="M4 17v3h16v-3" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6" /><path d="M12 7.5h.01" /></>,
  subida: <><path d="M7 20V7" /><path d="M4 10l3-3 3 3" /><path d="M7 20h11" /><path d="M18 20v-5" /></>,
  taca: <><path d="M8 3h8l-.6 5.5a3.4 3.4 0 0 1-6.8 0z" /><path d="M12 12v8" /><path d="M8.5 20.5h7" /></>,
  valvula: <><path d="M4 8l8 4-8 4z" /><path d="M20 8l-8 4 8 4z" /><path d="M12 12V5" /><path d="M9 5h6" /></>,
  barra: <><rect x="3" y="14" width="18" height="7" rx="2" /><path d="M7.5 17.5h.01M12 17.5h.01M16.5 17.5h.01" /><path d="M9 4h6M8 8h8" /></>,
  alfinete: <><path d="M12 17v5" /><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" /></>,
  alfineteLivre: <><path d="M2 2l20 20" /><path d="M12 17v5" /><path d="M9 9v1.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h11" /><path d="M15 9.34V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H7.89" /></>,
  fechar: <path d="M6 6l12 12M18 6L6 18" />,
  lupa: <><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></>,
  bluetooth: <path d="M7 7l10 10-5 4V3l5 4L7 17" />,
  adicionar: <path d="M12 5v14M5 12h14" />,
  prancheta: <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4V3h6v1" /><path d="M9 10h6M9 14h6M9 18h3" /></>,
  enviar: <><path d="M21 3L10 14" /><path d="M21 3l-7 18-4-7-7-4z" /></>,
  circuito: <><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M9 4v16M4 12h5" /><circle cx="15" cy="12" r="3" /><path d="M15 9v-5M15 15v5" /></>,
  ajuda: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7" /><path d="M12 17h.01" /></>,
  microfone: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0" /><path d="M12 18v3" /></>,
  livro: <><path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5z" /><path d="M12 6.5v13" /></>,
  casa: <path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" />,
  medir: <><path d="M4 18a9 9 0 1 1 16 0" /><path d="M12 14l4-5" /></>,
  ferramenta: <path d="M14.5 6.5a4.5 4.5 0 0 0-5.9 5.9L3 18l3 3 5.6-5.6a4.5 4.5 0 0 0 5.9-5.9L14.5 12.5 11.5 9.5z" />,
  grafico: <path d="M4 4v16h16M7 15l4-5 3 3 5-7" />,
  gota: <path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" />,
  balanca: <path d="M12 4v16M5 8h14M5 8l-2 6h4zM19 8l-2 6h4z" />,
  compressor: <><rect x="5" y="7" width="14" height="13" rx="5" /><path d="M9 7V3M15 7V3M8 13h8" /></>,
  controlador: <><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M7 10v4M11 10v4M16 10h.01M16 14h.01" /></>,
  ciclo: <path d="M4 9a8 8 0 0 1 14-3l2 2M20 15a8 8 0 0 1-14 3l-2-2M20 3v5h-5M4 21v-5h5" />,
  floco: <path d="M12 3v18M4 7.5l16 9M20 7.5l-16 9" />,
  planta: <path d="M4 4h16v16H4zM4 12h7M11 4v5M14 20v-6h6" />,
  sobe: <path d="M12 19V6M6 12l6-6 6 6" />,
  desce: <path d="M12 5v13M6 12l6 6 6-6" />,
  pausa: <path d="M8 5v14M16 5v14" />,
  tocar: <path d="M7 4l12 8-12 8z" />,
  salvar: <path d="M6 4h12v17l-6-4-6 4z" />,
  relogio: <><circle cx="12" cy="12" r="6" /><path d="M9 6.5L9.5 2h5L15 6.5M9 17.5l.5 4.5h5l.5-4.5M12 9.5V12l1.5 1.5" /></>,
  limpar: <><path d="M4 7h16" /><path d="M10 11v6M14 11v6" /><path d="M6 7l1 13h10l1-13" /><path d="M9 7V4h6v3" /></>,
};

export type NomeIcone = keyof typeof CAMINHOS;

export function Icone({ nome, tamanho = 20, espessura = 2.2 }: { nome: NomeIcone; tamanho?: number; espessura?: number }) {
  return (
    <svg class="icone" width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width={espessura} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      {CAMINHOS[nome]}
    </svg>
  );
}
