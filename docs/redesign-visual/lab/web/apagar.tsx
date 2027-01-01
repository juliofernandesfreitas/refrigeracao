/** Apagar relatórios prontos: o arquivo em Downloads e a linha da lista. Sempre pede confirmação. */
import { useEffect, useState } from 'preact/hooks';
import { K, grava, le, type Guardado } from './pecas';
import { msg, relatorio, type NaPasta } from './ponte';

/** Tira da lista o que não existe mais. Arquivo que o Android recusou apagar continua nela. */
export function semEstes(g: Guardado[], foram: Set<string>): Guardado[] { return g.map((x) => ({ ...x, arquivos: x.arquivos.filter((a) => !foram.has(a.uri)) })).filter((x) => x.arquivos.length); }

export function ApagarArquivos({ nome, confirma, uris, depois }: { nome: string; confirma: string; uris: () => Promise<string[]>; depois: () => void }) {
  const [pede, setP] = useState(false), [ocupado, setO] = useState(false), [s, setS] = useState('');
  const vai = async () => {
    setO(true); setS('');
    try {
      const r = await relatorio.apagar({ uris: await uris() }), sumidos = r.falhas.filter((f) => f.motivo === 'sumido'), ruins = r.falhas.filter((f) => f.motivo !== 'sumido');
      grava(K.arquivos, semEstes(le<Guardado[]>(K.arquivos, []), new Set([...r.apagados, ...sumidos.map((f) => f.uri)])));
      setS([ruins.length ? `${ruins.length} não ${ruins.length === 1 ? 'foi apagado' : 'foram apagados'}: ${ruins[0].motivo}` : '', sumidos.length ? 'Parte já não estava na pasta do Lab. Se ainda vir o arquivo em Downloads, apague por lá.' : ''].filter(Boolean).join('. ')); depois();
    } catch (e) { setS(msg(e)); }
    setO(false); setP(false);
  };
  return <>{pede ? <><button class="ts-ap" disabled={ocupado} onClick={vai}>{confirma}</button><button disabled={ocupado} onClick={() => setP(false)}>Manter</button></> : <button onClick={() => { setS(''); setP(true); }}>{nome}</button>}{s && <p role="status" class="lab-erro">{s}</p>}</>;
}

export function ApagarTodos({ depois }: { depois: () => void }) {
  const [l, setL] = useState<NaPasta[] | null>(null), [s, setS] = useState(''), ler = () => relatorio.listar().then((r) => setL(r.arquivos), () => setL(null)); useEffect(() => { void ler(); }, []);
  if (!l) return null; const mb = l.reduce((t, x) => t + x.bytes, 0) / 1e6;
  return <><h2>Arquivos na pasta do Lab</h2><p role="status">{l.length === 0 ? s || 'Nenhum arquivo.' : `${l.length} ${l.length === 1 ? 'arquivo' : 'arquivos'}, ${mb < 0.1 ? 'menos de 0,1' : mb.toFixed(1).replace('.', ',')} MB, contando os antigos que já saíram da lista.`}</p>
    {l.length > 0 && <div class="lab-exp"><ApagarArquivos nome="Apagar todos" confirma={l.length === 1 ? 'Apagar 1 arquivo' : `Apagar os ${l.length} arquivos`} uris={async () => [...new Set([...l.map((x) => x.uri), ...le<Guardado[]>(K.arquivos, []).flatMap((g) => g.arquivos.map((a) => a.uri))])]} depois={() => { setS('Tudo apagado.'); void ler(); depois(); }} /></div>}
    <p class="lab-nota">Sai de Downloads e não volta. Suas notas e os testes guardados dentro do Lab continuam; cada teste tem o Apagar dele, em Testes de desempenho.</p></>;
}
