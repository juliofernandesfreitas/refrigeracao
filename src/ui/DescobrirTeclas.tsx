/**
 * Procurar troca de função: o app manda sozinho códigos que o fabricante não documenta e para no primeiro que mudar o
 * alicate, à procura do que F1 a F4 fazem. Vai em quatro partes, para o técnico acompanhar o visor.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { FAIXAS_DA_BUSCA, buscarFuncao, hexa, resumoDaLeitura } from '../bluetooth/buscaFuncao';
import { apertarTecla, situacaoAlicate } from './AlicateBluetooth';
import { Folha } from './comp/Folha';

/** proximo: código em que a parte recomeça; passa do fim quando ela terminou. */
interface Parte { proximo: number; achados: string[]; nota: string }
/** Fica na memória enquanto o app está aberto: fechar a folha não perde o que já foi testado. */
let guardadas: Parte[] = FAIXAS_DA_BUSCA.map(([de]) => ({ proximo: de, achados: [], nota: '' }));

const leituraAgora = () => { const s = situacaoAlicate(); return s.estado === 'lendo' ? s.leitura : null; };

export function textoDaBusca(partes: readonly Parte[]): string {
  const linhas = partes.flatMap((p, i) => {
    const [de, ate] = FAIXAS_DA_BUSCA[i];
    if (p.proximo === de && !p.nota.trim()) return [];
    const ultimo = p.proximo > de ? `testado até ${hexa(p.proximo - 1)}` : 'não testado';
    return [`${hexa(de)} a ${hexa(ate)}: ${ultimo}, ${p.achados.length ? p.achados.join('; ') : 'nada mudou'}${p.nota.trim() ? ` | ${p.nota.trim()}` : ''}`];
  });
  return ['Busca de função do CMS061', ...linhas].join('\n');
}

export function DescobrirTeclas({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const [comecou, setComecou] = useState(false);
  const [partes, setPartes] = useState(guardadas);
  const [rodando, setRodando] = useState<number | null>(null);
  const [codigo, setCodigo] = useState(0);
  const [msg, setMsg] = useState('');
  const parar = useRef(false);
  useEffect(() => () => { parar.current = true; }, []);
  const guardar = (i: number, p: Partial<Parte>) => {
    guardadas = guardadas.map((x, k) => (k === i ? { ...x, ...p } : x));
    setPartes(guardadas);
  };
  const procurar = async (i: number) => {
    const ate = FAIXAS_DA_BUSCA[i][1];
    parar.current = false;
    setMsg('');
    setRodando(i);
    const r = await buscarFuncao({
      de: guardadas[i].proximo, ate, ler: leituraAgora, enviar: (c) => apertarTecla(c),
      esperar: (ms) => new Promise((ok) => setTimeout(ok, ms)), parar: () => parar.current,
      aoTestar: (c) => { setCodigo(c); guardar(i, { proximo: c + 1 }); },
    });
    setRodando(null);
    if (r.fim === 'mudou') {
      guardar(i, { achados: [...guardadas[i].achados, `${hexa(r.codigo)}: ${r.antes} → ${r.depois}`] });
      setMsg(`O código ${hexa(r.codigo)} mudou o alicate: ${r.antes} → ${r.depois}. Confira o visor e toque em Continuar.`);
    } else if (r.fim === 'caiu') {
      guardar(i, { achados: [...guardadas[i].achados, `conexão caiu perto do ${hexa(r.codigo)}`] });
      setMsg(`A conexão caiu perto do código ${hexa(r.codigo)}. Veja se o alicate continua ligado antes de continuar.`);
    } else if (r.fim === 'nada') setMsg('Parte terminada: nenhum outro código mudou a leitura.');
  };
  const fechar = () => { parar.current = true; aoFechar(); };
  const copiar = async () => {
    try { await navigator.clipboard.writeText(textoDaBusca(partes)); setMsg('Resultado copiado.'); } catch { setMsg('Não deu para copiar neste celular.'); }
  };
  return (
    <Folha aberta={aberta} titulo="Procurar troca de função" aoFechar={fechar} rotuloFechar="Fechar">
      {!comecou ? (
        <div class="ali-descobrir">
          <p><b>Antes de começar:</b> tire as pontas de prova, deixe a garra sem nenhum fio e o alicate em corrente AC.</p>
          <p>O app manda sozinho códigos que o fabricante não explica e para se algum mudar o alicate.</p>
          <p class="foto-aviso"><b>Risco:</b> algum código pode mudar uma configuração ou a calibração do alicate. Se aparecer algo estranho no visor, toque em Parar. Depois da busca, confira uma medida conhecida.</p>
          <button type="button" class="botao botao-principal" onClick={() => setComecou(true)}>Entendi o risco, continuar</button>
        </div>
      ) : (
        <div class="ali-descobrir">
          <p class="nota">São quatro partes, de até um minuto cada. Fique olhando o visor do alicate e anote o que o app não vê, como menu ou apito.</p>
          {FAIXAS_DA_BUSCA.map(([de, ate], i) => {
            const p = partes[i];
            const acabou = p.proximo > ate;
            const ativa = rodando === i;
            return (
              <div class={`ali-codigo${p.achados.length ? ' mudou' : ''}`} key={de}>
                {ativa
                  ? <button type="button" class="botao botao-perigo" onClick={() => { parar.current = true; }}>Parar</button>
                  : <button type="button" class="botao botao-secundario" disabled={rodando !== null || acabou} onClick={() => void procurar(i)}>{acabou ? 'Pronta' : p.proximo > de ? 'Continuar' : `Parte ${i + 1}`}</button>}
                <span role="status">{ativa ? `Testando ${hexa(codigo)}, até ${hexa(ate)}` : p.achados.length ? p.achados.join('; ') : acabou ? 'Nada mudou' : p.proximo > de ? `Parou no ${hexa(p.proximo - 1)}` : 'Não testada'}</span>
                {p.proximo > de && !ativa && <input type="text" value={p.nota} placeholder="O que mudou no visor?" aria-label={`Anotação da parte ${i + 1}`} onInput={(e) => guardar(i, { nota: e.currentTarget.value })} />}
              </div>
            );
          })}
          <p class="nota" role="status">{msg || `Alicate agora: ${resumoDaLeitura(leituraAgora())}`}</p>
          <button type="button" class="botao botao-principal" disabled={rodando !== null || partes.every((p, i) => p.proximo === FAIXAS_DA_BUSCA[i][0])} onClick={() => void copiar()}>Copiar resultado</button>
        </div>
      )}
    </Folha>
  );
}
