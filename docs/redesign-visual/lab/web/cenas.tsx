/** Lista de cenas do Lab. Tudo no Lab (avaliar, conferir layout, medir) trabalha com esta lista: para avaliar outras telas, troque só este arquivo. */
import type { VNode } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { prepara } from '../../prototipo/src/base';
import { Lz, Modos, NOMES, VS, Versao, type V } from '../../prototipo/src/telas';
import { MODOS } from '../../prototipo/src/modos';
import { Controles, Minha, PRONTAS, useMinha } from '../../prototipo/src/minha';

export interface Cena {
  id: string; nome: string; grupo: 'versoes' | 'modos' | 'minha';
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

export const CENAS: Cena[] = [
  ...VS.map((v): Cena => ({ id: v, nome: NOMES[v], grupo: 'versoes', El: ({ ir }) => <Versao v={v} troca={(n: V) => ir(n)} /> })),
  { id: 'modos', nome: 'App com modos', grupo: 'modos', El: () => <Modos />, topoEscuro: true },
  ...MODOS.flatMap((m, i) => m.v.map((_, k): Cena => ({ id: `modo-${m.id}-${k}`, nome: `Modo ${m.nome}, ${m.vn[k]}`, grupo: 'modos', El: () => <Modos />, antes: () => { prepara('m.modo', i); prepara('m.sub', { [m.id]: k }); }, topoEscuro: true, soConferir: true }))),
  { id: 'minha', nome: 'Montar a minha', grupo: 'minha', El: DaMinha, Ajustes: AjustesDaMinha },
  ...PRONTAS.map(([n, c], i): Cena => ({ id: `minha-${i}`, nome: `Pronta: ${n}`, grupo: 'minha', El: () => <Lz><Minha c={c} /></Lz>, soConferir: true })),
];
/** Cena animada usada enquanto as métricas são testadas: precisa produzir quadros o tempo todo. */
export const CENA_TESTE = CENAS.find((c) => c.id === 'd')!;
/** Ações de campo, pelo rótulo do botão: pedem 56 dp. */
export const CAMPO = /^(parar|ler|voltar a ler|ver diagnóstico|funções|buscar|todas as funções|ciente|entender|órbitas|menu)\b/i;
