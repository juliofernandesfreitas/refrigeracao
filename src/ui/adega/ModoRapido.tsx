/** Carga térmica › modo rápido: medidas, uso, vidro, sol e local. O resto fica assumido e à vista. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { CIDADES, DISTANCIA_CONFERIR_KM, cidadeMaisProxima } from '../../core/adega/clima';
import { MICROCLIMA_ADEGA, type UsoAdega } from '../../core/adega/microclima';
import { type Orientacao, type TipoVidro, VIDROS, vidro } from '../../core/cargaTermica';
import { NOME_FABRICANTE, buscarCompressores, fluidosDoCatalogo, normalizarCodigo } from '../../core/compressores';
import { carregarFoto } from '../../foto/carregar';
import { NOME_IA, iaEmUso, lerAdegaComIa, useEscolhaIa, type FotoAdega } from '../../foto/ia';
import { buscarElevacao } from '../Altitude';
import { posicao } from '../automatico';
import { CampoNumero, Cartao, Selecao, lerNumero } from '../campos';
import { NOMES_SUPERFICIE, aplicarCidade, foiInformado, informar, metodoDoAr, responderArSala, type FormAdega, type IdSuperficie, type SuperficieForm } from '../cargaAdega';
import { Icone } from '../comp/Icone';
import { ouvir, pararDeOuvir } from '../ditado';
import { gravarCondicoes, lerCondicoes } from './conferencias';
import { interpretarAdega } from './ditadoAdega';
import { CHAVE_MODELOS, MODELOS, aplicarModelo, criarModelo, lerModelos, type ModeloAdega } from './modelos';
import { premissas } from './premissas';

type Mudar = (g: (f: FormAdega) => FormAdega) => void;
const USOS = (Object.keys(MICROCLIMA_ADEGA) as UsoAdega[]).map((id) => ({ id, nome: MICROCLIMA_ADEGA[id].nome }));
const LADOS: IdSuperficie[] = ['frente', 'fundo', 'esquerda', 'direita', 'teto'];
const CURTO: Record<string, string> = { frente: 'Da porta', fundo: 'Fundo', esquerda: 'Esquerda', direita: 'Direita', teto: 'Teto' };

export function ModoRapido({ f, mudar, altitude }: { f: FormAdega; mudar: Mudar; altitude: number }) {
  const set = (m: Partial<FormAdega>, confirmar?: string[]) => mudar((x) => informar(x, m, confirmar));
  const sup = (id: IdSuperficie, m: Partial<SuperficieForm>, confirmar: string[] = []) =>
    mudar((x) => informar(x, { superficies: x.superficies.map((s) => (s.id === id ? { ...s, ...m } : s)) }, confirmar.map((k) => `sup.${id}.${k}`)));
  const s = (id: IdSuperficie) => f.superficies.find((x) => x.id === id)!;
  const comVidro = (id: IdSuperficie) => s(id).vidroTodo || (lerNumero(s(id).vidroM2) ?? 0) > 0;
  const vidros = LADOS.filter(comVidro), sol = LADOS.filter((id) => s(id).lado === 'rua-sol');
  const tipoInformado = vidros.length > 0 && vidros.every((id) => foiInformado(f, `sup.${id}.vidro`));
  const abertas = foiInformado(f, 'portas.passagens');
  const lista = premissas(f, altitude);

  return (
    <div class="adega-rapido">
      <Entradas f={f} mudar={mudar} />
      <Cartao titulo="Adega">
        <label class="campo-livre"><span class="campo-rotulo">Cliente ou local</span>
          <input type="text" value={f.nome} placeholder="Opcional" autocomplete="off" onInput={(e) => { const nome = (e.target as HTMLInputElement).value; mudar((x) => ({ ...x, nome })); }} /></label>
        <Selecao rotulo="Uso" valor={f.uso} opcoes={USOS} onValor={(uso) => set({ uso }, ['uso'])} />
        <div class="lado-campos lado-campos-3">
          <CampoNumero rotulo="Comprimento" unidade="m" valor={f.c} onValor={(c) => set({ c })} negativo={false} />
          <CampoNumero rotulo="Largura" unidade="m" valor={f.l} onValor={(l) => set({ l })} negativo={false} />
          <CampoNumero rotulo="Altura" unidade="m" valor={f.a} onValor={(a) => set({ a })} negativo={false} />
        </div>
        <p class="nota">Medidas de dentro. A parede da porta e a do fundo têm o comprimento.</p>
      </Cartao>

      <Cartao titulo="Paredes">
        <p class="adega-pergunta">Quais são de vidro?</p>
        <div class="chips">
          {LADOS.map((id) => <button type="button" aria-pressed={comVidro(id)} class={`chip${comVidro(id) ? ' ativo' : ''}`}
            onClick={() => sup(id, comVidro(id) ? { vidroTodo: false, vidroM2: '' } : { vidroTodo: true, vidroM2: '' })}>{CURTO[id]}</button>)}
        </div>
        {vidros.length > 0 && (
          <Selecao<TipoVidro | ''> rotulo="Tipo do vidro" valor={tipoInformado ? s(vidros[0]).vidro : ''}
            opcoes={[{ id: '', nome: `Não sei (usa ${vidro(s(vidros[0]).vidro).nome})` }, ...VIDROS.map((v) => ({ id: v.id, nome: v.nome }))]}
            onValor={(v) => { if (v) vidros.forEach((id) => sup(id, { vidro: v }, ['vidro'])); else mudar((x) => ({ ...x, informados: x.informados.filter((k) => !/^sup\.\w+\.vidro$/.test(k)) })); }} />
        )}
        <p class="adega-pergunta">Quais pegam sol por fora?</p>
        <div class="chips">
          {LADOS.map((id) => { const on = sol.includes(id); return <button type="button" aria-pressed={on} class={`chip${on ? ' ativo' : ''}`} onClick={() => sup(id, { lado: on ? 'sala' : 'rua-sol' }, ['lado'])}>{CURTO[id]}</button>; })}
        </div>
        {sol.filter((id) => id !== 'teto').map((id) => (
          <Selecao<Exclude<Orientacao, 'telhado'>> rotulo={`${NOMES_SUPERFICIE[id]}, virada para`} valor={s(id).orientacao as 'N'} onValor={(orientacao) => sup(id, { orientacao }, ['orientacao'])}
            opcoes={[{ id: 'N', nome: 'Norte' }, { id: 'L', nome: 'Leste' }, { id: 'O', nome: 'Oeste' }, { id: 'S', nome: 'Sul' }]} />
        ))}
        {sol.length === 0 && <p class="nota">As que não pegam sol contam como viradas para dentro do imóvel.</p>}
      </Cartao>

      <Local f={f} mudar={mudar} />

      <Cartao titulo="Porta">
        <CampoNumero rotulo="Aberturas por dia" valor={abertas ? f.portas.passagens : ''} formato="linha" negativo={false}
          onValor={(v) => { if (v) set({ portas: { ...f.portas, passagens: v } }, ['portas.passagens']); else mudar((x) => ({ ...x, portas: { ...x.portas, passagens: '20' }, informados: x.informados.filter((k) => k !== 'portas.passagens') })); }}
          ajuda={metodoDoAr(f) === 'trocas' ? 'Sem saber, o app calcula pelo volume.' : 'Adega pequena: o app calcula por aberturas e assume 20 por dia.'} />
        {metodoDoAr(f) === 'portas' && <p class="nota">Conta a porta aberta. Borracha ruim deixa entrar mais ar, e isso não está na conta.</p>}
      </Cartao>

      <Cartao titulo="O que o app está usando">
        <ul class="adega-premissas">
          {lista.map((p) => <li><span><strong>{p.nome}</strong>{p.valor}</span><em class={`adega-origem adega-origem-${p.origem}`}>{p.origem === 'local' ? 'do local' : p.origem === 'parte' ? 'em parte' : p.origem}</em></li>)}
        </ul>
        <button type="button" class="botao botao-secundario carga-copiar" onClick={() => { mudar((x) => ({ ...x, modo: 'completo' })); window.scrollTo({ top: 0 }); }}>Mudar os assumidos na tela completa</button>
      </Cartao>
    </div>
  );
}

// ------------------------------------------------------------------ Local e ar da sala

/** Cidade (GPS ou lista) e a pergunta do ar-condicionado da sala. Usado também na tela completa. */
export function Local({ f, mudar, semCampos }: { f: FormAdega; mudar: Mudar; semCampos?: boolean }) {
  const [msg, setMsg] = useState('');
  const [buscando, setBuscando] = useState(false);
  const vivo = useVivo();
  const gps = async () => {
    setBuscando(true); setMsg('Buscando a posição…');
    const p = await posicao();
    if (!vivo.current) return;
    if (!p) { setBuscando(false); setMsg('Sem GPS agora. Escolha a cidade.'); return; }
    const { latitude: lat, longitude: lon } = p.coords;
    const { cidade, km } = cidadeMaisProxima(lat, lon);
    const altitudeM = await buscarElevacao(lat, lon);
    if (!vivo.current) return;
    setBuscando(false);
    mudar((x) => aplicarCidade(x, cidade, { lat, altitudeM, km }));
    setMsg(`${km > DISTANCIA_CONFERIR_KM ? `A cidade mais próxima da lista está longe (${Math.round(km)} km): confira a temperatura da rua no verão. ` : ''}${altitudeM === null ? `Sem internet: altitude de ${cidade.nome}.` : ''}`);
  };
  const confirmada = foiInformado(f, 'salaT');
  return (
    <Cartao titulo="Local e sala">
      <div class="chips">
        <button type="button" class="chip chip-gps" disabled={buscando} onClick={() => void gps()}><Icone nome="local" tamanho={16} /> Usar o GPS</button>
        {CIDADES.map((c) => <button type="button" aria-pressed={f.local === c.nome} class={`chip${f.local === c.nome ? ' ativo' : ''}`} onClick={() => { setMsg(''); mudar((x) => aplicarCidade(x, c)); }}>{c.nome}</button>)}
      </div>
      <p class="nota" aria-live="polite">{msg || (f.local ? `${f.local}: rua a ${f.ruaT} °C e ${f.ruaUr}% no verão, altitude ${f.altitude} m.` : 'O clima de verão e a altitude vêm da cidade.')}</p>
      <p class="adega-pergunta">O ar-condicionado da sala fica ligado o dia todo?</p>
      <div class="chips">
        {([['ligado', 'Sim'], ['desligado', 'Não']] as const).map(([id, nome]) => <button type="button" aria-pressed={f.arSala === id} class={`chip${f.arSala === id ? ' ativo' : ''}`} onClick={() => mudar((x) => responderArSala(x, id))}>{nome}</button>)}
      </div>
      {f.arSala && (
        <>
          {!semCampos && <div class="lado-campos">
              <CampoNumero rotulo="Sala" unidade="°C" valor={f.salaT} onValor={(salaT) => mudar((x) => informar(x, { salaT }))} />
              <CampoNumero rotulo="Umidade sala" unidade="%" valor={f.salaUr} onValor={(salaUr) => mudar((x) => informar(x, { salaUr }))} negativo={false} />
            </div>}
          {!confirmada && (
            <div class="carga-linha-chave"><span>{f.arSala === 'desligado' ? 'Sem ar, a sala pode ficar como a rua. Confere?' : 'A sala fica assim?'}</span>
              <button type="button" class="botao botao-secundario botao-pilula" onClick={() => mudar((x) => informar(x, {}, ['salaT', 'salaUr']))}><Icone nome="ok" />Confirmar</button></div>
          )}
        </>
      )}
    </Cartao>
  );
}

function useVivo() {
  const vivo = useRef(true);
  useEffect(() => { vivo.current = true; return () => { vivo.current = false; }; }, []);
  return vivo;
}

// ------------------------------------------------------------------ Modelos, voz e foto

interface Proposta { titulo: string; itens: string[]; aplicar: (() => void) | null }

function Entradas({ f, mudar }: { f: FormAdega; mudar: Mudar }) {
  const [meus, setMeus] = useState<ModeloAdega[]>(() => lerModelos(localStorage.getItem(CHAVE_MODELOS)));
  const [nome, setNome] = useState<string | null>(null);
  const [ouvindo, setOuvindo] = useState(false);
  const [parcial, setParcial] = useState('');
  const [lendo, setLendo] = useState(false);
  const [erro, setErro] = useState('');
  const [prop, setProp] = useState<Proposta | null>(null);
  const arquivo = useRef<HTMLInputElement>(null);
  const vivo = useVivo();
  const ia = iaEmUso(useEscolhaIa(false));
  const gravar = (l: ModeloAdega[]) => { setMeus(l); try { localStorage.setItem(CHAVE_MODELOS, JSON.stringify(l)); } catch { /* sem espaço */ } };

  const ditar = async () => {
    if (ouvindo) { pararDeOuvir(); return; }
    setErro(''); setProp(null); setParcial(''); setOuvindo(true);
    const r = await ouvir((t) => { if (vivo.current) setParcial(t); });
    if (!vivo.current) return;
    setOuvindo(false); setParcial('');
    if ('erro' in r) { setErro(r.erro); return; }
    const d = interpretarAdega(r.texto, f);
    if (d.itens.length === 0) { setErro(`Não entendi os dados${r.texto ? ` em "${r.texto}"` : ''}. Tente: "três por dois, dois e quarenta de altura, frente de vidro duplo".`); return; }
    setProp({ titulo: `Ouvi: "${r.texto}"`, itens: d.itens, aplicar: () => mudar((x) => {
      // Interpreta de novo sobre o formulário atual, para não desfazer o que mudou nesse meio-tempo.
      const e = interpretarAdega(r.texto, x);
      const g = e.arSala ? responderArSala(x, e.arSala) : x;
      const ditos = e.mudanca.superficies?.filter((n, i) => n !== x.superficies[i] && n.vidro !== x.superficies[i].vidro).map((n) => `sup.${n.id}.vidro`) ?? [];
      return informar(g, e.mudanca, [...Object.keys(e.mudanca).filter((k) => k !== 'superficies' && k !== 'portas'), ...(e.mudanca.portas ? ['portas.passagens'] : []), ...ditos]);
    }) });
  };

  const fotografar = async (e: Event) => {
    const campo = e.target as HTMLInputElement, a = campo.files?.[0];
    campo.value = '';
    if (!a) return;
    setErro(''); setProp(null);
    if (!ia) { setErro('Nenhuma IA ligada no site. Veja em Mais › Configurações.'); return; }
    setLendo(true);
    try { const r = await lerAdegaComIa((await carregarFoto(a)).jpeg, ia); if (vivo.current) setProp(propostaDaFoto(r, mudar)); }
    catch (x) { if (vivo.current) setErro(x instanceof Error ? x.message : 'Não deu para ler a foto.'); }
    finally { if (vivo.current) setLendo(false); }
  };

  return (
    <Cartao titulo="Começar por">
      <div class="chips">
        {[...MODELOS, ...meus].map((m) => <button type="button" class="chip" onClick={() => { mudar((x) => aplicarModelo(x, m)); setErro(''); setProp({ titulo: `Modelo "${m.nome}" aplicado`, itens: ['As medidas, o local e a sala ficaram como estavam.', 'Confira o vidro e o sol abaixo.'], aplicar: null }); }}>{m.nome}</button>)}
      </div>
      <div class="adega-botoes">
        <button type="button" class="botao botao-secundario" onClick={() => void ditar()}><Icone nome="microfone" />{ouvindo ? 'Terminar' : 'Ditar'}</button>
        <button type="button" class="botao botao-secundario" disabled={lendo} onClick={() => arquivo.current?.click()}><Icone nome="camera" />{lendo ? 'Lendo…' : 'Foto'}</button>
        <input ref={arquivo} type="file" accept="image/*" capture="environment" hidden onChange={(e) => void fotografar(e)} />
      </div>
      {ouvindo && <p class="nota" aria-live="polite">{parcial || 'Ouvindo… fale as medidas, o vidro e a temperatura da sala.'}</p>}
      {lendo && ia && <p class="nota">A foto foi para o {NOME_IA[ia]} ler.</p>}
      {erro && <p class="alerta atencao" role="status"><Icone nome="alerta" />{erro}</p>}
      {prop && (
        <div class="adega-proposta" role="status">
          <p><strong>{prop.titulo}</strong></p>
          <ul class="novidade-itens">{prop.itens.map((i) => <li>{i}</li>)}</ul>
          <div class="adega-botoes">
            {prop.aplicar && <button type="button" class="botao botao-principal" onClick={() => { prop.aplicar!(); setProp(null); }}>Está certo, usar</button>}
            <button type="button" class="botao botao-secundario" onClick={() => setProp(null)}>{prop.aplicar ? 'Descartar' : 'Entendi'}</button>
          </div>
        </div>
      )}
      {nome === null ? <button type="button" class="botao botao-texto" onClick={() => setNome('')}>Salvar esta adega como modelo</button> : (
        <>
          <label class="campo-livre"><span class="campo-rotulo">Nome do modelo</span><input type="text" value={nome} maxLength={40} onInput={(e) => setNome((e.target as HTMLInputElement).value)} /></label>
          <div class="adega-botoes">
            <button type="button" class="botao botao-principal" disabled={!nome.trim()} onClick={() => { gravar([...meus, criarModelo(f, nome, String(Date.now()))]); setNome(null); }}>Salvar</button>
            <button type="button" class="botao botao-secundario" onClick={() => setNome(null)}>Cancelar</button>
          </div>
          {meus.map((m) => <div class="carga-linha-chave"><span>{m.nome}</span><button type="button" class="botao botao-texto perigo" onClick={() => gravar(meus.filter((x) => x.id !== m.id))}>Apagar</button></div>)}
        </>
      )}
    </Cartao>
  );
}

/** O que a IA leu, para conferir. Medidas e tipo do vidro nunca vêm da foto. */
function propostaDaFoto(r: FotoAdega, mudar: Mudar): Proposta {
  const itens: string[] = [], acoes: (() => void)[] = [];
  if (r.tipo === 'placa') {
    itens.push(`Placa: ${[r.fabricante, r.modelo, r.fluido, r.corrente_A ? `${String(r.corrente_A).replace('.', ',')} A` : null].filter(Boolean).join(' · ') || 'nada legível'}`);
    const c = r.modelo ? buscarCompressores(r.modelo)[0] : undefined;
    if (c) { itens.push(`No catálogo do app: ${NOME_FABRICANTE[c.fabricante]} ${c.modelo}. Vai para a Conferência.`); acoes.push(() => gravarCondicoes({ ...lerCondicoes(), compressorId: c.id })); }
    else if (r.modelo) itens.push('Esse modelo não está no catálogo do app.');
    const fl = fluidosDoCatalogo().find((x) => normalizarCodigo(x) === normalizarCodigo(r.fluido ?? ''));
    if (fl) { itens.push(`Fluido do projeto: ${fl}`); acoes.push(() => mudar((x) => informar(x, { fluido: fl }, ['fluido']))); }
  } else {
    if (r.parede === 'vidro' || r.porta === 'vidro') {
      itens.push(r.parede === 'vidro' ? 'Parede da porta: toda de vidro' : 'A porta é de vidro: informe a área do vidro na tela completa.');
      if (r.parede === 'vidro') acoes.push(() => mudar((x) => informar(x, { superficies: x.superficies.map((s) => (s.id === 'frente' ? { ...s, vidroTodo: true, vidroM2: '' } : s)) })));
    } else if (r.parede) {
      const construcao = r.parede;
      itens.push(`Parede da porta: ${construcao === 'painel' ? 'painel isolante' : 'alvenaria'}`);
      acoes.push(() => mudar((x) => informar(x, { superficies: x.superficies.map((s) => (s.id === 'frente' ? { ...s, construcao } : s)) })));
    }
    itens.push('Confirme você: medidas, tipo do vidro e espessura do isolante.');
  }
  if (r.observacao) itens.push(`Dúvida da IA: ${r.observacao}`);
  return { titulo: 'A IA leu na foto', itens, aplicar: acoes.length ? () => acoes.forEach((a) => a()) : null };
}
