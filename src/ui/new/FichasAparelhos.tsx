import { useState } from 'preact/hooks';
import { Folha } from '../comp/Folha';
import { SubAbas } from '../comp/SubAbas';
import { FICHAS_APARELHOS_NEW, type FichaAparelhos } from '../fichas';
import { Ic } from './base';
import type { NomeGlifo } from './glifos';

const PRINCIPAIS: readonly FichaAparelhos[] = ['vivo', 'grafico', 'vacuometro', 'alicate'];
const ICONES: Partial<Record<FichaAparelhos, NomeGlifo>> = {
  gravacoes: 'FolderOpen', relogio: 'Clock', transmissao: 'Radio', foto: 'Camera', bluetooth: 'Bluetooth',
};
const DESCRICAO: Partial<Record<FichaAparelhos, string>> = {
  gravacoes: 'Leituras salvas de cada atendimento',
  relogio: 'Leituras no Galaxy Watch',
  transmissao: 'Acompanhar de outro celular, pela internet',
  foto: 'Ler um manifold ou etiqueta pela câmera',
  bluetooth: 'Registrar o tráfego de um aparelho novo',
};

/** Fichas de Aparelhos no New: Ao vivo | Gráfico | Vácuo | Alicate, e as demais num último botão "Mais". */
export function FichasAparelhosNew({ ativa, aoEscolher }: { ativa: FichaAparelhos; aoEscolher: (f: FichaAparelhos) => void }) {
  const [aberta, setAberta] = useState(false);
  const extras = FICHAS_APARELHOS_NEW.filter((f) => !PRINCIPAIS.includes(f.id));
  const extraAtiva = extras.find((f) => f.id === ativa);
  const fichas = [
    ...FICHAS_APARELHOS_NEW.filter((f) => PRINCIPAIS.includes(f.id)),
    { id: (extraAtiva?.id ?? 'mais') as FichaAparelhos, nome: extraAtiva ? extraAtiva.nome.replace(' Bluetooth', '') : 'Mais' },
  ];
  return (
    <>
      <SubAbas rotulo="Aparelhos" fichas={fichas} ativa={ativa} colunas={5}
        aoEscolher={(id) => (PRINCIPAIS.includes(id) ? aoEscolher(id) : setAberta(true))} />
      <Folha aberta={aberta} titulo="Mais em Aparelhos" aoFechar={() => setAberta(false)}>
        <div class="nw-secao">
          {extras.map((f) => (
            <button type="button" key={f.id} class="nw-item" aria-current={f.id === ativa ? 'page' : undefined}
              onClick={() => { aoEscolher(f.id); setAberta(false); }}>
              <span class="nw-iconbox"><Ic n={ICONES[f.id] ?? 'Ellipsis'} t={22} /></span>
              <span class="nw-item-texto"><b>{f.nome}</b><small>{DESCRICAO[f.id]}</small></span>
              {f.id === ativa ? <Ic n="Check" t={20} cor="#59E4A1" /> : <Ic n="ChevronRight" t={20} cor="#AEBDCC" />}
            </button>
          ))}
        </div>
      </Folha>
    </>
  );
}
