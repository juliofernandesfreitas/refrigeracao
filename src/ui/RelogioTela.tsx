import { useEffect, useState } from 'preact/hooks';
import { ouvirEnvioRelogio, ponteRelogio, type Andamento, type EstadoRelogio } from '../relogio/ponte';
import { buscarVersaoRelogio, type VersaoRelogio } from '../relogio/versoes';
import { Icone } from './comp/Icone';

/** Preferência desta tela: mostrar também as versões de teste (montadas de ramos de trabalho). */
const CHAVE = 'refrigeracao.relogio.v1';
function lerTeste(): boolean { try { return JSON.parse(localStorage.getItem(CHAVE) ?? '{}').teste === true; } catch { return false; } }
function gravarTeste(teste: boolean) { try { localStorage.setItem(CHAVE, JSON.stringify({ teste })); } catch { /* sem espaço */ } }

function Dado({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div class="sobre-dado">
      <dt>{rotulo}</dt>
      <dd>{valor}</dd>
    </div>
  );
}

/** Aparelhos › Relógio: ligação com o Galaxy Watch, versão do app do relógio e atualização. */
export function RelogioTela() {
  const [temPonte, setTemPonte] = useState<boolean | null>(null);
  const [estado, setEstado] = useState<EstadoRelogio | null>(null);
  const [entregues, setEntregues] = useState(0);
  const [teste, setTeste] = useState(lerTeste);
  const [nova, setNova] = useState<VersaoRelogio | null>(null);
  const [erroVersao, setErroVersao] = useState<string | null>(null);
  const [andamento, setAndamento] = useState<Andamento | null>(null);

  useEffect(() => ouvirEnvioRelogio(setEntregues), []);

  // Procura o relógio ao abrir e a cada 10 s.
  useEffect(() => {
    let vivo = true;
    let tempo: ReturnType<typeof setTimeout> | undefined;
    const olhar = async () => {
      const p = await ponteRelogio();
      if (!vivo) return;
      setTemPonte(!!p);
      if (!p) return;
      try { const e = await p.estado(); if (vivo) setEstado(e); } catch { /* tenta de novo */ }
      if (vivo) tempo = setTimeout(() => void olhar(), 10000);
    };
    void olhar();
    return () => { vivo = false; if (tempo) clearTimeout(tempo); };
  }, []);

  // Andamento da atualização (baixando, enviando…).
  useEffect(() => {
    let parar: (() => void) | undefined;
    void ponteRelogio().then(async (p) => {
      if (!p) return;
      const h = await p.addListener('andamento', setAndamento);
      parar = () => void h.remove();
    });
    return () => parar?.();
  }, []);

  // Versão mais nova publicada.
  useEffect(() => {
    let vivo = true;
    setErroVersao(null);
    buscarVersaoRelogio(teste)
      .then((v) => { if (vivo) setNova(v); })
      .catch(() => { if (vivo) setErroVersao('Sem internet para ver se há versão nova do relógio.'); });
    return () => { vivo = false; };
  }, [teste]);

  if (temPonte === false) {
    return (
      <section class="cartao">
        <h2 class="cartao-titulo">O relógio precisa do APK novo do celular</h2>
        <p class="nota">A ligação com o Galaxy Watch é uma parte nativa do app. Instale o APK novo do celular uma vez; depois as leituras vão para o relógio sozinhas.</p>
      </section>
    );
  }
  if (temPonte === null || !estado) {
    return (
      <section class="cartao">
        <p class="foto-estado" role="status"><span class="girando" aria-hidden="true" />Procurando o relógio…</p>
      </section>
    );
  }

  const relogio = estado.relogios[0];
  const instalada = estado.versaoCodigo;
  const temNova = !!(nova && relogio && (instalada === undefined || nova.codigo > instalada));
  const ocupado = andamento?.etapa === 'baixando' || andamento?.etapa === 'enviando';

  const atualizar = async () => {
    const p = await ponteRelogio();
    if (!p || !nova) return;
    setAndamento({ etapa: 'baixando', fracao: 0, mensagem: 'Baixando a versão nova…' });
    try { await p.atualizar({ url: nova.url }); } catch (e) {
      setAndamento({ etapa: 'erro', fracao: 0, mensagem: e instanceof Error ? e.message : String(e) });
    }
  };

  return (
    <>
      <section class="cartao">
        <h2 class="cartao-titulo">Relógio</h2>
        {!estado.servicos && (
          <p class="foto-aviso" role="alert"><Icone nome="alerta" />Este celular não respondeu pelo serviço de relógios do Google. Confira se o app Galaxy Wearable está instalado e o relógio pareado.</p>
        )}
        {estado.servicos && !relogio && (
          <p class="nota">Nenhum relógio com o app Refrigeração por perto. Na primeira vez o app do relógio é instalado pelo PC; depois, abra o app no relógio uma vez e volte aqui.</p>
        )}
        <dl class="sobre-dados">
          <Dado rotulo="Relógio" valor={relogio ? `${relogio.nome}${relogio.proximo ? '' : ' (longe)'}` : 'não encontrado'} />
          <Dado rotulo="Leituras ao vivo" valor={entregues > 0 ? 'enviando ao relógio' : relogio ? 'aguardando' : '—'} />
          <Dado rotulo="App no relógio" valor={instalada !== undefined ? `versão ${estado.versaoNome ?? instalada}` : relogio ? 'abra o app no relógio uma vez' : '—'} />
          <Dado rotulo="Versão mais nova" valor={nova ? `${nova.nome}${nova.teste ? ' (teste)' : ''}` : erroVersao ? '—' : 'nenhuma publicada'} />
        </dl>
        {erroVersao && <p class="nota">{erroVersao}</p>}
      </section>

      <section class="cartao">
        <h2 class="cartao-titulo">Atualizar o relógio</h2>
        <p class="nota">O celular baixa a versão nova e manda pelo Bluetooth. No relógio aparece "Atualizar o app?": toque em Atualizar.</p>
        {andamento && (
          <div class={`relogio-andamento ${andamento.etapa}`} role="status">
            <span>{andamento.etapa === 'erro' ? <Icone nome="alerta" /> : null}{andamento.mensagem}</span>
            {ocupado && <span class="relogio-barra" aria-hidden="true"><i style={{ width: `${Math.round(andamento.fracao * 100)}%` }} /></span>}
          </div>
        )}
        <button type="button" class="botao botao-principal" disabled={!temNova || ocupado} onClick={() => void atualizar()}>
          <Icone nome="atualizar" />
          {temNova && nova ? `Atualizar relógio para ${nova.nome}` : relogio ? 'Relógio em dia' : 'Sem relógio'}
        </button>
        <label class="relogio-teste">
          <input type="checkbox" checked={teste} onChange={(e) => { const v = (e.target as HTMLInputElement).checked; setTeste(v); gravarTeste(v); }} />
          <span>Mostrar versões de teste</span>
        </label>
      </section>

      <section class="cartao">
        <h2 class="cartao-titulo">Depuração sem fio</h2>
        <p class="nota">Em breve: instalar e atualizar o relógio direto do celular, sem tocar no relógio e sem PC. Serve também para a primeira instalação.</p>
      </section>
    </>
  );
}
