import type { Faixa } from '../../core/perfis';
import {
  GUARDA_VINHO, SERVICO_VINHO, faixaParaAdega, servicoVinho, sugerirServico, type TipoVinho, type ZonaAdega,
} from '../../core/adega/vinhos';

/** °C como o técnico lê: vírgula decimal (6, 8,5). */
export const grau = (n: number) => String(n).replace('.', ',');
const faixaTexto = ([a, b]: Faixa) => (a === b ? `${grau(a)} °C` : `${grau(a)} a ${grau(b)} °C`);
const nomes = (tipos: TipoVinho[]) => tipos.map((t) => servicoVinho(t).nome.toLowerCase()).join(', ');
const mesmaFaixa = (a?: Faixa | null, b?: Faixa) => !!a && !!b && a[0] === b[0] && a[1] === b[1];

/**
 * Escolha dos vinhos que o cliente quer servir e a temperatura sugerida para a adega (F-007, seção 1.1.1).
 * Com aoAplicar, cada sugestão tem um botão que grava a faixa na temperatura da adega do app.
 */
export function VinhosCliente({ tipos, aoMudarTipos, aoAplicar, faixaAtual }: {
  tipos: TipoVinho[];
  aoMudarTipos: (t: TipoVinho[]) => void;
  aoAplicar?: (f: Faixa) => void;
  /** Faixa gravada hoje na adega, para marcar o botão que já está em uso. */
  faixaAtual?: Faixa | null;
}) {
  const alternar = (id: TipoVinho) => aoMudarTipos(tipos.includes(id) ? tipos.filter((t) => t !== id) : [...tipos, id]);
  const s = sugerirServico(tipos);
  const botao = (f: Faixa, rotulo: string) => aoAplicar && (
    mesmaFaixa(faixaAtual, f)
      ? <p class="nota vinhos-em-uso">Em uso na adega: {faixaTexto(f)}.</p>
      : <button type="button" class="botao botao-secundario" onClick={() => aoAplicar(f)}>{rotulo}</button>
  );
  const zona = (z: ZonaAdega, i?: number) => (
    <div class="vinhos-zona">
      <p class="vinhos-temp">
        {i !== undefined && <span class="vinhos-zona-nome">Zona {i + 1}: </span>}
        <strong>{grau(z.setpoint)} °C</strong> <span class="vinhos-faixa">(de {faixaTexto(z.faixa)})</span>
      </p>
      <p class="nota">{nomes(z.tipos).replace(/^./, (c) => c.toUpperCase())}.</p>
      {botao(faixaParaAdega(z), i === undefined ? `Usar ${faixaTexto(faixaParaAdega(z))} na adega` : `Usar a zona ${i + 1} (${faixaTexto(faixaParaAdega(z))}) na adega`)}
    </div>
  );
  const maisFria = s.zonas.length ? s.zonas[0].setpoint : null;
  return (
    <div class="vinhos-cliente">
      <p class="nota">Toque nos vinhos que o cliente quer servir na adega:</p>
      <div class="chips" role="group" aria-label="Vinhos do cliente">
        {SERVICO_VINHO.map((v) => (
          <button type="button" class={`chip ${tipos.includes(v.id) ? 'ativo' : ''}`} aria-pressed={tipos.includes(v.id)} onClick={() => alternar(v.id)}>
            {v.nome} · {grau(v.ideal)} °C
          </button>
        ))}
      </div>

      {s.zonas.length === 1 && zona(s.zonas[0])}

      {s.zonas.length > 1 && (
        <>
          <p class="nota vinhos-alerta">
            Esses vinhos não cabem numa temperatura só. O certo é uma adega de {s.zonas.length} zonas (ou {s.zonas.length} adegas), uma para cada:
          </p>
          {s.zonas.map((z, i) => zona(z, i))}
          {s.umaZonaSo && (
            <p class="nota">
              Se a adega tiver uma zona só, deixe a {grau(s.umaZonaSo.setpoint)} °C e tire da adega antes de servir, para esquentar:{' '}
              {s.umaZonaSo.esquentar.map((e) => `${servicoVinho(e.tipo).nome.toLowerCase()} até ${faixaTexto(e.faixa)}`).join('; ')}.
            </p>
          )}
        </>
      )}

      {maisFria !== null && maisFria < 12 && (
        <p class="nota">
          Abaixo de 10 a 12 °C, porta ou parede de vidro pode suar do lado de fora: use vidro duplo Low-E com argônio, ou vidro aquecido.
        </p>
      )}

      <div class="vinhos-zona">
        <p class="nota">
          <strong>Para guardar</strong> (envelhecer), qualquer vinho fica a {faixaTexto(GUARDA_VINHO.faixa)} (ótimo {grau(GUARDA_VINHO.ideal)} °C),
          com {GUARDA_VINHO.ur[0]} a {GUARDA_VINHO.ur[1]}% de umidade. A tabela de serviço vale para a adega de servir.
        </p>
        {botao(GUARDA_VINHO.faixa, `Usar a guarda (${faixaTexto(GUARDA_VINHO.faixa)}) na adega`)}
      </div>
    </div>
  );
}

/** Tabela completa de temperatura de serviço (consulta). */
export function TabelaVinhos() {
  return (
    <table class="tabela tabela-vinhos">
      <thead><tr><th>Vinho</th><th>Ideal</th><th>Faixa</th></tr></thead>
      <tbody>
        {SERVICO_VINHO.map((v) => (
          <tr>
            <td><strong>{v.nome}</strong><br /><span class="vinhos-exemplos">{v.exemplos}</span></td>
            <td class="num">{grau(v.ideal)} °C</td>
            <td class="num">{faixaTexto(v.faixa)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
