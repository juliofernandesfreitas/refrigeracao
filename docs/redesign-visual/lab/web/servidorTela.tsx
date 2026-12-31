/** Tela do Teste do servidor: escolher, acompanhar, ler o resultado e enviar. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { Escolha, Exportar, Pagina, grava, le } from './pecas';
import { aparelho, msg, type Info } from './ponte';
import { novo, textoServidor } from './relatorio';
import { limpar, testarAtualizacao, testarRelogio, veredito, type Ganchos, type Nota, type Parte, type ResultadoServidor } from './servidor';

const K = 'lab.servidor.v1', VER: Record<Nota, string> = { ok: 'Funcionou', aviso: 'Funcionou com avisos', falha: 'Falhou', nao: 'Não conferido' }, SEL: Record<Nota, string> = { ok: 'Certo', aviso: 'Aviso', falha: 'Falhou', nao: 'Não feito' };
export const REDES: Record<string, string> = { wifi: 'Wi-Fi', movel: 'dados móveis', cabo: 'cabo', outra: 'outra rede', nenhuma: 'sem internet' };
type Quais = 'dois' | 'relogio' | 'atualizacao';
let parar: (() => void) | null = null;
/** Voltar do Android durante o teste interrompe e faz a limpeza, em vez de sair no meio. */
export const pararServidor = () => { if (!parar) return false; parar(); return true; };

const Bloco = ({ nome, p }: { nome: string; p: Parte }) => <section><h2>{nome}: {VER[veredito(p.linhas)].toLowerCase()}</h2><ul class="lab-lin sv">{p.linhas.map((l) => <li><div class="lab-cab"><strong>{l.nome}</strong><b class={`sv-n sv-${l.nota}`}>{SEL[l.nota]}</b></div><span>{l.texto}</span></li>)}</ul></section>;

export function Servidor({ voltar, info, lerInfo }: { voltar: () => void; info: Info | null; lerInfo: () => Promise<Info | null> }) {
  const [quais, setQ] = useState<Quais>('dois'), [queda, setD] = useState<'lab' | 'aviao'>('lab'), [res, setR] = useState<ResultadoServidor | null>(() => le(K, null)), [and, setA] = useState<{ t: string; p: number } | null>(null), [erro, setE] = useState(''), para = useRef(false);
  // Sobra de um teste que o Android fechou no meio.
  useEffect(() => { limpar().catch(() => {}); return () => { para.current = true; }; }, []);
  const roda = async () => {
    para.current = false; parar = () => { para.current = true; setA((x) => x && { ...x, t: 'Parando e apagando os dados de teste' }); }; setE(''); setA({ t: 'Preparando', p: 0 }); await aparelho.telaAcesa({ ligar: true }).catch(() => {});
    const i = await lerInfo(), dois = quais === 'dois', G = (de: number, larg: number): Ganchos => ({ parou: () => para.current, passo: (t, p) => setA({ t: para.current ? 'Parando e apagando os dados de teste' : t, p: de + larg * p }), ...(globalThis as { __labServidor?: Partial<Ganchos> }).__labServidor });
    try {
      const relogio = quais !== 'atualizacao' ? await testarRelogio(G(0, dois ? 0.8 : 1), queda === 'aviao') : null, atualizacao = quais !== 'relogio' && !para.current ? await testarAtualizacao(G(dois ? 0.8 : 0, dois ? 0.2 : 1)) : null;
      const r: ResultadoServidor = { quando: new Date().toISOString(), rede: String(i?.rede ?? 'outra'), relogio, atualizacao, interrompido: para.current, veredito: veredito([...(relogio?.linhas ?? []), ...(atualizacao?.linhas ?? [])]) }; setR(r); grava(K, r);
    } catch (x) { setE(msg(x)); }
    parar = null; setA(null); await aparelho.telaAcesa({ ligar: false }).catch(() => {});
  };
  if (and) return <Pagina titulo="Teste do servidor" voltar={() => pararServidor()}><p role="status" class="sv-p">{and.t}</p><div class="ts-bar"><b style={{ width: `${Math.round(and.p * 100)}%` }} /></div><p class="lab-nota">Deixe o Lab aberto. Se parar agora, os dados de teste são apagados do mesmo jeito.</p><div class="lab-exp"><button onClick={() => pararServidor()}>Parar</button></div></Pagina>;
  return <Pagina titulo="Teste do servidor" voltar={voltar}>
    <p>Usa a internet do celular para conferir o servidor do relógio e a atualização do aplicativo.</p>
    <Escolha nome="O que testar" ops={[['dois', 'Os dois'], ['relogio', 'Relógio'], ['atualizacao', 'Atualização']]} v={quais} muda={setQ} />
    {quais !== 'atualizacao' && <Escolha nome="Queda da internet" ops={[['lab', 'O Lab corta sozinho'], ['aviao', 'Eu ligo o modo avião']]} v={queda} muda={setD} />}
    <div class="lab-exp"><button class="lab-forte" onClick={roda}>{res ? 'Testar de novo' : 'Começar'}</button></div>
    <p class="lab-nota">{quais === 'relogio' ? 'Leva cerca de 2 min.' : quais === 'atualizacao' ? 'Leva menos de 1 min e baixa cerca de 6 MB.' : 'Leva cerca de 2 min e baixa cerca de 6 MB.'} As leituras são inventadas, em contas criadas na hora e apagadas no fim.</p>{erro && <p role="status" class="lab-erro">{erro}</p>}
    {res && <><p class={`sv-v sv-${res.veredito}`} role="status">{VER[res.veredito]}<small>{new Date(res.quando).toLocaleString('pt-BR')}, {REDES[res.rede] ?? res.rede}{res.interrompido ? ', interrompido' : ''}</small></p>
      {res.relogio && <Bloco nome="Servidor do relógio" p={res.relogio} />}{res.atualizacao && <Bloco nome="Atualização" p={res.atualizacao} />}
      <Exportar tipo="servidor" faz={() => { const r = novo('servidor', info, res); return [r, textoServidor(r, res, VER, SEL, REDES)]; }} /></>}
    <p class="lab-nota">Mede do celular ao servidor e de volta. Não prova que o relógio recebe: para isso, use o relógio longe do celular.</p>
  </Pagina>;
}
