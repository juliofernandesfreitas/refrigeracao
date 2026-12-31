/** Lista de cenas do Lab. Tudo no Lab (avaliar, conferir layout, medir) trabalha com esta lista: para avaliar outras telas, troque só este arquivo. */
import type { VNode } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { prepara } from '../../prototipo/src/base';
import { Lz, Modos, Quatro, NOMES, VS, Versao, type V } from '../../prototipo/src/telas';
import { MODOS } from '../../prototipo/src/modos';
import { QUATRO, type Identidade } from '../../prototipo/src/quatro';
import { MODOS_REAIS, Oficial, TEMAS, type Alvo } from './oficial';
import { Controles, Minha, PRONTAS, useMinha } from '../../prototipo/src/minha';

export interface Cena {
  id: string; nome: string; grupo: 'real' | 'temas' | 'reais' | 'quatro' | 'versoes' | 'modos' | 'minha';
  /** Cena do aplicativo oficial: tema e modo a abrir. Ausente nas telas de estudo. */
  alvo?: Alvo;
  /** Desenha a cena em tela cheia. `ir` abre outra cena (o botão de alternar entre versões irmãs usa isto). */
  El: (x: { ir: (id: string) => void }) => VNode;
  /** Ajustes próprios da cena, mostrados no menu do Lab. */
  Ajustes?: () => VNode;
  /** Estado a preparar antes de abrir. */
  antes?: () => void;
  /** A faixa de cima é escura mesmo no tema claro: muda a cor dos ícones do Android. */
  topoEscuro?: boolean;
  /** Só entra na conferência automática; não aparece em Avaliar. */
  soConferir?: boolean;
}
/** A tela e os ajustes de "Montar a minha" ficam em lugares diferentes do Lab: o estado é um só. */
let atual: ReturnType<typeof useMinha>['c'] | undefined; const ouvintes = new Set<() => void>();
function useMinhaComum() {
  const m = useMinha(), [, tique] = useState(0);
  useEffect(() => { const f = () => tique((x) => x + 1); ouvintes.add(f); return () => { ouvintes.delete(f); }; }, []);
  atual ??= m.c;
  return { ...m, c: atual, setC: ((n: typeof m.c) => { atual = n; ouvintes.forEach((f) => f()); }) as typeof m.setC };
}
const DaMinha = () => { const m = useMinhaComum(); return <Lz><Minha c={m.c} /></Lz>; };
const AjustesDaMinha = () => <Controles m={useMinhaComum()} raiz={() => document.querySelector('.lab-cena')} />;

/** Abre o app de quatro modos num modo e numa identidade fixos, sem mexer na escolha guardada da pessoa. */
export const fixaQuatro = (v: string, ident: Identidade) => { const m = QUATRO.find((x) => x.v.includes(v))!; prepara('q.fixo', { modo: m.id, sub: { [m.id]: m.v.indexOf(v) }, ident, mov: 'economico' }); };
/** Versões que estão no app de quatro modos. */
export const FINALISTAS = QUATRO.flatMap((m) => m.v.map((v) => ({ id: `q-${v}`, v, nome: `${m.nome}, ${v.toUpperCase()}` })));

/** Aplicativo oficial: os 11 temas e as seis telas dos quatro modos, com o código e os estilos reais. */
export const TEMAS_REAIS: Cena[] = TEMAS.map(([t, nome]): Cena => ({ id: `t-${t}`, nome: `Tema ${nome}`, grupo: 'temas', alvo: { tema: t }, El: () => <Oficial alvo={{ tema: t }} /> }));
const modoReal = (v: string, modo: string, nome: string, identidade: Identidade): Cena => { const alvo: Alvo = { tema: 'modos', modo, versao: v, identidade }; return { id: identidade === 'uni' ? `o-${v}` : `o-${v}-p`, nome: identidade === 'uni' ? `${nome}, no aplicativo` : `${nome}, no aplicativo, identidade do modo`, grupo: 'reais', alvo, El: () => <Oficial alvo={alvo} />, topoEscuro: true }; };
export const MODOS_NO_APP: Cena[] = MODOS_REAIS.map(([v, m, n]) => modoReal(v, m, n, 'uni'));
export const MODOS_NO_APP_P: Cena[] = MODOS_REAIS.map(([v, m, n]) => modoReal(v, m, n, 'propria'));

export const CENAS: Cena[] = [
  { id: 'real', nome: 'Aplicativo Refrigeração', grupo: 'real', El: () => <Oficial /> },
  ...TEMAS_REAIS, ...MODOS_NO_APP, ...MODOS_NO_APP_P,
  { id: 'quatro', nome: 'App com quatro modos', grupo: 'quatro', El: () => <Quatro />, antes: () => prepara('q.fixo', undefined), topoEscuro: true },
  ...VS.map((v): Cena => ({ id: v, nome: NOMES[v], grupo: 'versoes', El: ({ ir }) => <Versao v={v} troca={(n: V) => ir(n)} /> })),
  ...FINALISTAS.map((f): Cena => ({ id: f.id, nome: f.nome, grupo: 'quatro', El: () => <Quatro />, antes: () => fixaQuatro(f.v, 'uni'), topoEscuro: true, soConferir: true })),
  ...FINALISTAS.map((f): Cena => ({ id: `${f.id}-p`, nome: `${f.nome}, identidade do modo`, grupo: 'quatro', El: () => <Quatro />, antes: () => fixaQuatro(f.v, 'propria'), topoEscuro: true, soConferir: true })),
  { id: 'modos', nome: 'App com sete modos, estudo', grupo: 'modos', El: () => <Modos />, topoEscuro: true },
  ...MODOS.flatMap((m, i) => m.v.map((_, k): Cena => ({ id: `modo-${m.id}-${k}`, nome: `Modo ${m.nome}, ${m.vn[k]}`, grupo: 'modos', El: () => <Modos />, antes: () => { prepara('m.modo', i); prepara('m.sub', { [m.id]: k }); }, topoEscuro: true, soConferir: true }))),
  { id: 'minha', nome: 'Montar a minha', grupo: 'minha', El: DaMinha, Ajustes: AjustesDaMinha },
  ...PRONTAS.map(([n, c], i): Cena => ({ id: `minha-${i}`, nome: `Pronta: ${n}`, grupo: 'minha', El: () => <Lz><Minha c={c} /></Lz>, soConferir: true })),
];
/** Cena animada usada enquanto as métricas são testadas: precisa produzir quadros o tempo todo. */
export const CENA_TESTE = CENAS.find((c) => c.id === 'd')!;
/** Ações de campo, pelo rótulo do botão: pedem 56 dp. */
export const CAMPO = /^(parar|ler|voltar a ler|ver diagnóstico|funções|buscar|todas as funções|ciente|entender|órbitas|menu)\b/i;
