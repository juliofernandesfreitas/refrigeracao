import { useEffect, useState } from 'preact/hooks';
import { codigoValido, lerEndereco, ouvirEnvioRelogio, ponteRelogio, type Andamento, type EstadoRelogio } from '../relogio/ponte';
import { buscarVersaoRelogio, type VersaoRelogio } from '../relogio/versoes';
import { Icone } from './comp/Icone';

/** Preferências desta tela: versões de teste e se já pareou pela depuração sem fio. */
const CHAVE = 'refrigeracao.relogio.v1';
interface Prefs { teste?: boolean; pareado?: boolean; ip?: string }
function lerPrefs(): Prefs { try { return JSON.parse(localStorage.getItem(CHAVE) ?? '{}') as Prefs; } catch { return {}; } }
function gravarPrefs(m: Prefs) { try { localStorage.setItem(CHAVE, JSON.stringify({ ...lerPrefs(), ...m })); } catch { /* sem espaço */ } }
const lerTeste = () => lerPrefs().teste === true;
const gravarTeste = (teste: boolean) => gravarPrefs({ teste });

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
  /** Por onde vai a instalação em andamento: Bluetooth ou depuração sem fio. */
  const [via, setVia] = useState<'bt' | 'wifi'>('bt');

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
    // Procurar pode demorar (até 20 s sem relógio): o cartão de parear já aparece, porque
    // na primeira instalação o celular ainda não acha o relógio.
    return (
      <>
        <section class="cartao">
          <p class="foto-estado" role="status"><span class="girando" aria-hidden="true" />Procurando o relógio…</p>
        </section>
        {temPonte && (
          <DepuracaoSemFio nova={nova} ocupado={andamento?.etapa === 'baixando' || andamento?.etapa === 'conectando' || andamento?.etapa === 'instalando'}
            andamento={via === 'wifi' ? andamento : null}
            aoComecar={() => { setVia('wifi'); setAndamento({ etapa: 'baixando', fracao: 0, mensagem: 'Baixando a versão nova…' }); }}
            aoErro={(m) => setAndamento({ etapa: 'erro', fracao: 0, mensagem: m })} />
        )}
      </>
    );
  }

  const relogio = estado.relogios[0];
  const semApp = relogio ? undefined : estado.ligados?.[0];
  const instalada = estado.versaoCodigo;
  const temNova = !!(nova && relogio && (instalada === undefined || nova.codigo > instalada));
  const ocupado = andamento?.etapa === 'baixando' || andamento?.etapa === 'enviando' || andamento?.etapa === 'conectando' || andamento?.etapa === 'instalando';

  const atualizar = async () => {
    const p = await ponteRelogio();
    if (!p || !nova) return;
    setVia('bt');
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
        {estado.servicos && !relogio && semApp && (
          <p class="nota">O {semApp.nome} está ligado ao celular, mas ainda sem o app Refrigeração. Instale pelo cartão "Depuração sem fio", aqui embaixo.</p>
        )}
        {estado.servicos && !relogio && !semApp && (
          <p class="nota">Nenhum relógio ligado ao celular. Confira o Bluetooth e o app Galaxy Wearable. Se o relógio estiver ligado e sem o app, instale pelo cartão "Depuração sem fio", aqui embaixo.</p>
        )}
        <dl class="sobre-dados">
          <Dado rotulo="Relógio" valor={relogio ? `${relogio.nome}${relogio.proximo ? '' : ' (pela internet)'}` : semApp ? `${semApp.nome} (sem o app)` : 'não encontrado'} />
          <Dado rotulo="Leituras ao vivo" valor={entregues > 0 ? 'enviando ao relógio' : relogio ? 'aguardando' : '—'} />
          <Dado rotulo="App no relógio" valor={instalada !== undefined ? `versão ${estado.versaoNome ?? instalada}` : relogio ? 'abra o app no relógio uma vez' : '—'} />
          <Dado rotulo="Versão mais nova" valor={nova ? `${nova.nome}${nova.teste ? ' (teste)' : ''}` : erroVersao ? '—' : 'nenhuma publicada'} />
        </dl>
        {erroVersao && <p class="nota">{erroVersao}</p>}
      </section>

      <section class="cartao">
        <h2 class="cartao-titulo">Atualizar o relógio</h2>
        <p class="nota">O celular baixa a versão nova e manda pelo Bluetooth. No relógio aparece "Atualizar o app?": toque em Atualizar.</p>
        {andamento && via === 'bt' && <VistaAndamento a={andamento} ocupado={ocupado} />}
        <button type="button" class="botao botao-principal" disabled={!temNova || ocupado} onClick={() => void atualizar()}>
          <Icone nome="atualizar" />
          {temNova && nova ? `Atualizar relógio para ${nova.nome}` : relogio ? 'Relógio em dia' : 'Sem relógio'}
        </button>
        <label class="relogio-teste">
          <input type="checkbox" checked={teste} onChange={(e) => { const v = (e.target as HTMLInputElement).checked; setTeste(v); gravarTeste(v); }} />
          <span>Mostrar versões de teste</span>
        </label>
      </section>

      <DepuracaoSemFio nova={nova} ocupado={ocupado} andamento={via === 'wifi' ? andamento : null}
        aoComecar={() => { setVia('wifi'); setAndamento({ etapa: 'baixando', fracao: 0, mensagem: 'Baixando a versão nova…' }); }}
        aoErro={(m) => setAndamento({ etapa: 'erro', fracao: 0, mensagem: m })} />
    </>
  );
}

const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Instalar e atualizar o app do relógio pelo Wi-Fi (ADB), sem PC e sem tocar no relógio. */
function DepuracaoSemFio({ nova, ocupado, andamento, aoComecar, aoErro }: {
  nova: VersaoRelogio | null; ocupado: boolean; andamento: Andamento | null; aoComecar: () => void; aoErro: (m: string) => void;
}) {
  const [pareado, setPareado] = useState(() => lerPrefs().pareado === true);
  const [endPar, setEndPar] = useState('');
  const [codigo, setCodigo] = useState('');
  const [endConexao, setEndConexao] = useState(() => lerPrefs().ip ?? '');
  const [pareando, setPareando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  const parear = async () => {
    const e = lerEndereco(endPar);
    if (!e) { setAviso('Digite o endereço como aparece no relógio, por exemplo 192.168.0.15:37123.'); return; }
    if (!codigoValido(codigo)) { setAviso('O código tem 6 números.'); return; }
    const p = await ponteRelogio();
    if (!p) { setAviso('Este celular está sem a parte nativa do relógio: instale o APK novo do celular.'); return; }
    setAviso('Pareando… deixe a tela do código aberta no relógio.');
    setPareando(true);
    try {
      await p.parear({ host: e.host, porta: e.porta, codigo: codigo.trim() });
      setPareado(true);
      gravarPrefs({ pareado: true, ip: e.host });
      setCodigo('');
      setAviso('Pareado. O relógio lembra deste celular.');
    } catch (err) {
      setAviso(`Não pareou: ${msg(err)}`);
    } finally {
      setPareando(false);
    }
  };

  /** Instala o app do relógio ou, com `url`, outro APK da mesma versão (um mostrador). */
  const instalar = async (url = nova?.url) => {
    const p = await ponteRelogio();
    if (!p || !url) return;
    const e = lerEndereco(endConexao);
    if (e) gravarPrefs({ ip: endConexao.trim() });
    aoComecar();
    try { await p.instalarPorWifi({ url, ...(e ? { host: e.host, porta: e.porta } : {}) }); } catch (err) { aoErro(msg(err)); }
  };

  return (
    <section class="cartao">
      <h2 class="cartao-titulo">Depuração sem fio</h2>
      <p class="nota">Instala e atualiza o app do relógio direto do celular, sem PC e sem tocar no relógio. Serve também para a primeira instalação. Os dois precisam estar na mesma rede Wi-Fi.</p>
      {!pareado && (
        <>
          <ol class="relogio-passos">
            <li>No relógio, abra Configurações › Sobre o relógio › Software e toque 5 vezes em Versão do software. Isso liga as Opções do desenvolvedor.</li>
            <li>Em Configurações › Opções do desenvolvedor, ligue Depuração ADB e Depuração por Wi-Fi. Deixe o Wi-Fi do relógio ligado na mesma rede do celular.</li>
            <li>Em Depuração por Wi-Fi, toque em Parear novo dispositivo. O relógio mostra um código de 6 números e um endereço. Digite os dois aqui.</li>
          </ol>
          <label class="campo-livre">
            <span class="campo-rotulo">Endereço do pareamento (IP:porta)</span>
            <input type="text" inputMode="url" autocapitalize="off" spellcheck={false} value={endPar} autocomplete="off" placeholder="Ex.: 192.168.0.15:37123"
              onInput={(e) => setEndPar((e.currentTarget as HTMLInputElement).value)} />
          </label>
          <label class="campo-livre">
            <span class="campo-rotulo">Código de 6 números</span>
            <input type="text" inputMode="numeric" maxLength={6} value={codigo} autocomplete="one-time-code" placeholder="Ex.: 482913"
              onInput={(e) => setCodigo((e.currentTarget as HTMLInputElement).value.replace(/\D/g, ''))} />
          </label>
          <button type="button" class="botao botao-principal" disabled={pareando} onClick={() => void parear()}>
            {pareando ? <span class="girando" aria-hidden="true" /> : <Icone nome="ok" />}Parear com o relógio
          </button>
        </>
      )}
      {aviso && <p class="nota" role="status">{aviso}</p>}
      {pareado && (
        <>
          <p class="nota">Pareado. Para instalar, a Depuração por Wi-Fi precisa estar ligada no relógio.</p>
          {andamento && <VistaAndamento a={andamento} ocupado={ocupado} />}
          <button type="button" class="botao botao-principal" disabled={!nova || ocupado} onClick={() => void instalar()}>
            <Icone nome="atualizar" />{nova ? `Instalar ${nova.nome} pelo Wi-Fi` : 'Nenhuma versão publicada'}
          </button>
          {!!nova?.mostradores?.length && (
            <>
              <h3 class="relogio-subtitulo">Mostradores</h3>
              <p class="nota">Cada mostrador mostra as leituras do app (baixa, alta, SA, SR...). Instale o app do relógio antes. Depois, no relógio, toque e segure o mostrador, passe até o fim, toque em Adicionar e escolha o que tiver "Refrigeração" no nome.</p>
              {nova.mostradores.map((m) => (
                <button key={m.chave} type="button" class="botao botao-pilula" disabled={ocupado} onClick={() => void instalar(m.url)}>
                  <Icone nome="atualizar" />Instalar {m.nome} pelo Wi-Fi
                </button>
              ))}
            </>
          )}
          <label class="campo-livre">
            <span class="campo-rotulo">Se não achar o relógio sozinho: endereço da Depuração por Wi-Fi (IP:porta)</span>
            <input type="text" inputMode="url" autocapitalize="off" spellcheck={false} value={endConexao} autocomplete="off" placeholder="Ex.: 192.168.0.15:41235"
              onInput={(e) => setEndConexao((e.currentTarget as HTMLInputElement).value)} />
          </label>
          <button type="button" class="botao botao-pilula" onClick={() => { setPareado(false); gravarPrefs({ pareado: false }); setAviso(null); }}>Parear de novo</button>
        </>
      )}
    </section>
  );
}

function VistaAndamento({ a, ocupado }: { a: Andamento; ocupado: boolean }) {
  return (
    <div class={`relogio-andamento ${a.etapa}`} role="status">
      <span>{a.etapa === 'erro' ? <Icone nome="alerta" /> : null}{a.mensagem}</span>
      {ocupado && <span class="relogio-barra" aria-hidden="true"><i style={{ width: `${Math.round(a.fracao * 100)}%` }} /></span>}
    </div>
  );
}
