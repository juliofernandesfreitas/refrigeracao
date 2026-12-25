import { useState } from 'preact/hooks';
import { Folha } from '../comp/Folha';
import type { FichaAparelhos } from '../fichas';
import { useGravacoes } from '../gravacoes';
import type { Config } from '../config';
import { fluido as dadosFluido } from '../../core/saturacao';
import { UNIDADES } from '../../core/unidades';
import { lerNumero } from '../campos';
import { contasDoPainel } from '../../bluetooth/painel';
import { useManifoldAoVivo } from '../ManifoldBluetooth';
import { fmtMicrons, useVacuometro } from '../VacuometroTesto';
import { Dispositivos, fmtN } from './AoVivo';
import { COR, Cronometro, Ic, useSegundo } from './base';
import type { NomeGlifo } from './glifos';

type Lado = 'trabalho' | 'preferencias';
/** Lembra o lado escolhido enquanto o app está aberto (voltar à aba Mais não reinicia a escolha). */
let ladoGuardado: Lado = 'trabalho';

function Item({ icone, titulo, sub, aoTocar }: { icone: NomeGlifo; titulo: string; sub: string; aoTocar: () => void }) {
  return (
    <button type="button" class="nw-item" onClick={aoTocar}>
      <span class="nw-iconbox"><Ic n={icone} t={23} /></span>
      <span class="nw-item-texto"><b>{titulo}</b><small>{sub}</small></span>
      <Ic n="ChevronRight" t={20} cor="#AEBDCC" />
    </button>
  );
}

/** Tela Mais do New: "Trabalho" leva aos instrumentos e às medições; "Preferências" mostra os ajustes de sempre. */
interface PropsMais {
  cfg: Config;
  /** Equipamento e local em uma linha (fluido · sistema · altitude). */
  equipamento: string;
  abrirEquipamento: () => void;
  irPara: (f: FichaAparelhos) => void;
  preferencias: preact.ComponentChildren;
}

export function MaisNew({ cfg, equipamento, abrirEquipamento, irPara, preferencias }: PropsMais) {
  const [lado, setLadoBruto] = useState<Lado>(ladoGuardado);
  const [sensores, setSensores] = useState(false);
  const { lista, atual } = useGravacoes();
  const setLado = (l: Lado) => { ladoGuardado = l; setLadoBruto(l); };
  const salvas = lista.length;
  return (
    <>
      <div class="nw-seg" role="group" aria-label="Mostrar">
        <button type="button" aria-pressed={lado === 'trabalho'} onClick={() => setLado('trabalho')}>Trabalho</button>
        <button type="button" aria-pressed={lado === 'preferencias'} onClick={() => setLado('preferencias')}>Preferências</button>
      </div>
      {lado === 'preferencias' ? preferencias : (
        <>
          <div class="nw-secao">
            <Item icone="Gauge" titulo="Painel do manifold" sub="Pressões, temperaturas, SH e SR" aoTocar={() => irPara('vivo')} />
            <Item icone="ChartSpline" titulo="Histórico de leituras" sub="Curvas e exportação CSV" aoTocar={() => irPara('grafico')} />
            <Item icone="CircleGauge" titulo="Vacuômetro" sub="Testo 552 e meta de vácuo" aoTocar={() => irPara('vacuometro')} />
          </div>
          <h2 class="nw-h2">Atendimento</h2>
          <div class="nw-secao">
            <Item icone="Bluetooth" titulo="Sensores e relatório" sub="Dispositivos, equipamento e resumo da medição" aoTocar={() => setSensores(true)} />
            <Item icone="FolderOpen" titulo="Medições salvas"
              sub={`${salvas === 0 ? 'Nenhuma gravação' : salvas === 1 ? '1 gravação' : `${salvas} gravações`}${atual ? ' · gravando agora' : ''}`}
              aoTocar={() => irPara('gravacoes')} />
          </div>
          <Folha aberta={sensores} titulo="Atendimento" aoFechar={() => setSensores(false)}>
            {sensores && <Atendimento cfg={cfg} equipamento={equipamento} inicio={atual?.inicio ?? null}
              abrirEquipamento={() => { setSensores(false); abrirEquipamento(); }} />}
          </Folha>
        </>
      )}
    </>
  );
}

/** Dispositivos, o equipamento da visita e o resumo da medição, com os valores dos instrumentos agora. */
function Atendimento({ cfg, equipamento, inicio, abrirEquipamento }: { cfg: Config; equipamento: string; inicio: number | null; abrirEquipamento: () => void }) {
  const m = useManifoldAoVivo();
  const v = useVacuometro();
  const agora = useSegundo(inicio !== null);
  const [aviso, setAviso] = useState('');
  const u = cfg.unidade;
  const rotuloU = UNIDADES.find((x) => x.id === u)?.rotulo ?? u;
  const l = m.estado === 'lendo' ? m.leitura : null;
  const c = l ? contasDoPainel(l, cfg, u, lerNumero(cfg.altitude) ?? 0) : null;
  const casas = u === 'psig' || u === 'kPa' ? 0 : 1;
  const micr = v.estado === 'lendo' && v.leitura ? v.leitura.microns : undefined;
  const vacuo = micr === undefined ? '—' : micr === null ? '> 20.000' : fmtMicrons(micr);
  const texto = [
    `Atendimento · ${equipamento}`,
    `Baixa: ${fmtN(c?.pBaixa, casas)} ${rotuloU}`,
    `Alta: ${fmtN(c?.pAlta, casas)} ${rotuloU}`,
    c ? `Gás: ${dadosFluido(c.fluido).rotulo}${cfg.fluidoManual ? ' (escolhido à mão)' : ''}` : '',
    c?.sa != null ? `SA: ${fmtN(c.sa)} K` : '',
    c?.sr != null ? `SR: ${fmtN(c.sr)} K` : '',
    `Vácuo: ${vacuo} µmHg`,
  ].filter(Boolean).join('\n');
  const compartilhar = async () => {
    try {
      if (typeof navigator.share === 'function') { await navigator.share({ title: 'Resumo da medição', text: texto }); return; }
      await navigator.clipboard.writeText(texto);
      setAviso('Resumo copiado.');
    } catch { /* o técnico cancelou o envio */ }
  };
  return (
    <div class="nw-tela">
      <Dispositivos />
      <div class="nw-linha">
        <h2 class="nw-h2"><Ic n="ClipboardList" t={24} cor="#D1DAE7" />Relatório da visita</h2>
        <button type="button" class="nw-texto-botao" onClick={abrirEquipamento}><Ic n="Pencil" t={18} />Editar</button>
      </div>
      <div class="nw-secao">
        <button type="button" class="nw-item" onClick={abrirEquipamento}>
          <span class="nw-iconbox"><Ic n="Fan" t={23} /></span>
          <span class="nw-item-texto"><b>{equipamento}</b><small>Equipamento e local</small></span>
          <Ic n="ChevronRight" t={20} cor="#AEBDCC" />
        </button>
      </div>
      <div class="nw-linha">
        <h3 class="nw-h3">Resumo da medição</h3>
        {inicio !== null && <Cronometro s={(agora - inicio) / 1000} />}
      </div>
      <div class="nw-cartao nw-resumo">
        <div><small>Baixa</small><b style={`color:${COR.baixa}`}>{fmtN(c?.pBaixa, casas)} <span>{rotuloU}</span></b></div>
        <div><small>Alta</small><b style={`color:${COR.alta}`}>{fmtN(c?.pAlta, casas)} <span>{rotuloU}</span></b></div>
        <div><small>Vácuo</small><b style={`color:${COR.vacuo}`}>{vacuo} <span>µmHg</span></b></div>
      </div>
      <button type="button" class="nw-botao nw-primario" onClick={compartilhar}><Ic n="FileText" t={22} />Compartilhar resumo</button>
      {aviso && <p class="nw-info" role="status">{aviso}</p>}
    </div>
  );
}
