import { useEffect, useRef, useState } from 'preact/hooks';
import { carregarFoto, lerNoCelular, relerComCantos, type FotoCarregada } from '../foto/carregar';
import { NOME_IA, consultarIas, iaEmUso, lerComIa, useEscolhaIa, type Ia } from '../foto/ia';
import type { Cinza, Ponto } from '../foto/imagem';
import type { ResultadoLocal } from '../foto/leitorLocal';
import { idDoFluido } from '../core/fluidoManifold';
import { camposDaLeitura, conferir, type Conferencia, type LeituraVisor } from '../foto/visor';
import { UNIDADES } from '../core/unidades';
import type { Config } from './config';
import { CampoNumero } from './campos';
import { Folha } from './comp/Folha';
import { Icone } from './comp/Icone';

type Quad = [Ponto, Ponto, Ponto, Ponto];

interface Leitura {
  leitura: LeituraVisor;
  conferencia: Conferencia;
  /** Fluido que bate com o visor. */
  fluido: string;
  origem: 'celular' | 'ia';
  /** IA que leu, quando origem = 'ia'. */
  ia?: Ia;
  visor?: Cinza;
  /** Lido do print da tela do app do manifold. */
  print?: boolean;
}

interface Props {
  cfg: Config;
  /** Foto escolhida; null fecha a folha. */
  arquivo: File | null;
  aoFechar: () => void;
  aoPreencher: (campos: Record<string, string>) => void;
  aoTrocarFluido: (id: string) => void;
}

const CAMPOS: { k: string; rotulo: string; tipo: 'p' | 't' }[] = [
  { k: 'pBaixa', rotulo: 'Pressão', tipo: 'p' },
  { k: 'tSuccao', rotulo: 'Temp. sucção (TL)', tipo: 't' },
  { k: 'pAlta', rotulo: 'Pressão', tipo: 'p' },
  { k: 'tLiquido', rotulo: 'Temp. líquido (TH)', tipo: 't' },
];

/** Retângulo no meio da foto, para quando o visor não foi achado. */
function cantosPadrao(f: FotoCarregada): Quad {
  const mx = f.largura * 0.2, my = f.altura * 0.3;
  return [{ x: mx, y: my }, { x: f.largura - mx, y: my }, { x: f.largura - mx, y: f.altura - my }, { x: mx, y: f.altura - my }];
}

/** Desenha o visor endireitado (tons de cinza) num canvas. */
function VisorEndireitado({ visor }: { visor: Cinza }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    c.width = visor.largura;
    c.height = visor.altura;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(visor.largura, visor.altura);
    for (let i = 0; i < visor.px.length; i++) {
      const v = visor.px[i];
      img.data[i * 4] = v; img.data[i * 4 + 1] = v; img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }, [visor]);
  return <canvas ref={ref} class="foto-visor" aria-label="Visor recortado e endireitado" />;
}

/** Foto com os quatro cantos do visor, que o técnico pode arrastar. */
function AjusteCantos({ foto, cantos, aoMover, aoSoltar }: { foto: FotoCarregada; cantos: Quad; aoMover: (q: Quad) => void; aoSoltar: (q: Quad) => void }) {
  const svg = useRef<SVGSVGElement>(null);
  const arrastando = useRef<number | null>(null);
  const atual = useRef(cantos);
  atual.current = cantos;
  const r = Math.max(foto.largura, foto.altura) * 0.03;

  const ponto = (e: PointerEvent): Ponto => {
    const caixa = svg.current!.getBoundingClientRect();
    const x = ((e.clientX - caixa.left) / caixa.width) * foto.largura;
    const y = ((e.clientY - caixa.top) / caixa.height) * foto.altura;
    return { x: Math.min(foto.largura, Math.max(0, x)), y: Math.min(foto.altura, Math.max(0, y)) };
  };
  const mover = (e: PointerEvent) => {
    const i = arrastando.current;
    if (i === null) return;
    e.preventDefault();
    const q = [...atual.current] as Quad;
    q[i] = ponto(e);
    aoMover(q);
  };
  const soltar = () => {
    if (arrastando.current === null) return;
    arrastando.current = null;
    aoSoltar(atual.current);
  };

  return (
    <div class="foto-quadro">
      <img src={foto.jpeg} alt="Foto do manifold" class="foto-imagem" />
      <svg ref={svg} class="foto-cantos" viewBox={`0 0 ${foto.largura} ${foto.altura}`} preserveAspectRatio="none"
        onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar}>
        <polygon points={cantos.map((p) => `${p.x},${p.y}`).join(' ')} class="foto-contorno" />
        {cantos.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r={r * 0.55} class="foto-canto" />
            <circle cx={p.x} cy={p.y} r={r * 1.6} class="foto-canto-toque" aria-label={`Canto ${i + 1} do visor`}
              onPointerDown={(e) => { arrastando.current = i; svg.current?.setPointerCapture(e.pointerId); e.preventDefault(); }} />
          </g>
        ))}
      </svg>
    </div>
  );
}

export function FotoManifold({ cfg, arquivo, aoFechar, aoPreencher, aoTrocarFluido }: Props) {
  const [foto, setFoto] = useState<FotoCarregada | null>(null);
  const [cantos, setCantos] = useState<Quad | null>(null);
  const [res, setRes] = useState<Leitura | null>(null);
  const [campos, setCampos] = useState<Record<string, string>>({});
  const [ocupado, setOcupado] = useState<'abrindo' | 'lendo' | 'ia' | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const vez = useRef(0);
  const escolhaIa = useEscolhaIa(false);
  const ia = iaEmUso(escolhaIa);
  const nomeIa = ia ? NOME_IA[ia] : 'IA';
  const uni = UNIDADES.find((u) => u.id === cfg.unidade)!.rotulo;

  const usar = (l: Leitura) => {
    setRes(l);
    setCampos(camposDaLeitura(l.leitura, cfg.unidade));
    setErro(null);
  };

  const doCelular = (r: ResultadoLocal): Leitura => ({ leitura: r.leitura, conferencia: r.conferencia, fluido: r.fluido, origem: 'celular', visor: r.visor, print: r.print });

  useEffect(() => {
    if (!arquivo) return;
    void consultarIas(); // confere se a IA escolhida continua ligada no site
    const minha = ++vez.current;
    setFoto(null); setCantos(null); setRes(null); setCampos({}); setErro(null); setOcupado('abrindo');
    (async () => {
      const f = await carregarFoto(arquivo);
      if (minha !== vez.current) return;
      setFoto(f);
      setOcupado('lendo');
      const r = await lerNoCelular(f, cfg.fluido);
      if (minha !== vez.current) return;
      if (r) {
        // Print da tela do app: não tem visor para recortar, então não mostra os cantos.
        setCantos(r.print ? null : r.cantos);
        usar(doCelular(r));
      } else {
        setCantos(cantosPadrao(f));
        setErro(`Não achei o visor na foto. Arraste os quatro cantos até as bordas do visor ou use "Ler com ${nomeIa}".`);
      }
    })()
      .catch(() => { if (minha === vez.current) setErro('Não deu para abrir a foto. Tente outra.'); })
      .finally(() => { if (minha === vez.current) setOcupado(null); });
  }, [arquivo]);

  const reler = async (q: Quad) => {
    const minha = ++vez.current;
    setOcupado('lendo');
    try {
      const r = await relerComCantos(q, cfg.fluido);
      if (minha !== vez.current) return;
      if (r) usar(doCelular(r));
      else setErro(`Não deu para ler o visor nesse recorte. Ajuste os cantos ou use "Ler com ${nomeIa}".`);
    } catch {
      if (minha === vez.current) setErro('Não deu para ler a foto.');
    } finally {
      if (minha === vez.current) setOcupado(null);
    }
  };

  const comIa = async () => {
    if (!foto) return;
    if (!ia) { setErro('Nenhuma IA está ligada no site do app. Leia pelo celular ou digite os números.'); return; }
    const minha = ++vez.current;
    setOcupado('ia');
    setErro(null);
    try {
      const leitura = await lerComIa(foto.jpeg, cfg.fluido, ia);
      if (minha !== vez.current) return;
      const fluido = idDoFluido(leitura.fluido) ?? cfg.fluido;
      usar({ leitura, conferencia: conferir(leitura, fluido), fluido, origem: 'ia', ia });
    } catch (e) {
      if (minha === vez.current) setErro(e instanceof Error ? e.message : 'A IA não conseguiu ler agora.');
    } finally {
      if (minha === vez.current) setOcupado(null);
    }
  };

  const preencher = () => {
    const limpos = Object.fromEntries(Object.entries(campos).filter(([, v]) => v.trim() !== ''));
    aoPreencher(limpos);
  };

  const fechar = () => { vez.current++; aoFechar(); };
  const algumCampo = Object.values(campos).some((v) => v.trim() !== '');
  const outroFluido = res && res.fluido !== cfg.fluido ? res.fluido : null;
  const unidadeVisor = res?.leitura.unidade ?? 'psig';
  const convertido = res && unidadeVisor !== cfg.unidade;

  const campo = (k: string) => {
    const c = CAMPOS.find((x) => x.k === k)!;
    return (
      <CampoNumero rotulo={res?.print ? c.rotulo.replace('(TL)', '(TLOW)').replace('(TH)', '(THIGH)') : c.rotulo} unidade={c.tipo === 'p' ? uni : '°C'} valor={campos[k] ?? ''} sequencia={false}
        onValor={(v) => setCampos((x) => ({ ...x, [k]: v }))} />
    );
  };

  return (
    <Folha aberta={arquivo !== null} titulo="Foto do manifold" aoFechar={fechar} rotuloFechar="Fechar">
      <div class="foto">
        {ocupado && (
          <p class="foto-estado" role="status">
            <span class="girando" aria-hidden="true" />
            {ocupado === 'abrindo' ? 'Abrindo a foto…' : ocupado === 'lendo' ? 'Lendo o visor no celular…' : `Lendo com ${nomeIa}…`}
          </p>
        )}
        {erro && !ocupado && <p class="foto-aviso" role="alert"><Icone nome="alerta" />{erro}</p>}

        {res && !ocupado && (
          res.conferencia.conferida
            ? (
              <p class="foto-conferida">
                <Icone nome="ok" />
                {res.origem === 'ia' ? `Lido com ${res.ia ? NOME_IA[res.ia] : 'IA'}` : res.print ? 'Print do app lido no celular' : 'Lido no celular'} e conferido pela tabela P×T ({res.fluido}).
              </p>
            )
            : (
              <div class="foto-aviso">
                <Icone nome="alerta" />
                <div>
                  <p>{res.origem === 'ia' ? `Lido com ${res.ia ? NOME_IA[res.ia] : 'IA'}` : res.print ? 'Print do app lido no celular' : 'Lido no celular'}, mas não deu para conferir tudo. Confira os números com {res.print ? 'o print' : 'o visor'} antes de preencher.</p>
                  {res.conferencia.avisos.length > 0 && <ul>{res.conferencia.avisos.map((a) => <li>{a}</li>)}</ul>}
                </div>
              </div>
            )
        )}

        {res && outroFluido && !ocupado && (
          <div class="foto-fluido">
            <p>{res.print ? 'O print' : 'O visor'} está em <b>{outroFluido}</b> e o app em <b>{cfg.fluido}</b>{cfg.fluidoManual ? ', escolhido à mão' : ''}. As contas usam {cfg.fluido}.</p>
            <button type="button" class="botao botao-secundario botao-pilula" onClick={() => aoTrocarFluido(outroFluido)}>Usar {outroFluido}</button>
          </div>
        )}

        {(res || foto) && (
          <div class="foto-campos">
            <section class="foto-lado lado-baixa">
              <h3><span class="lado-marca" aria-hidden="true" />Baixa</h3>
              {campo('pBaixa')}
              {campo('tSuccao')}
            </section>
            <section class="foto-lado lado-alta">
              <h3><span class="lado-marca" aria-hidden="true" />Alta</h3>
              {campo('pAlta')}
              {campo('tLiquido')}
            </section>
          </div>
        )}
        {convertido && <p class="nota">Pressões convertidas de {UNIDADES.find((u) => u.id === unidadeVisor)?.rotulo ?? unidadeVisor} para {uni}.</p>}
        {res && res.leitura.th === null && <p class="nota">Sem pinça na alta ({res.print ? 'THIGH' : 'TH'}): digite a temperatura do líquido.</p>}

        <div class="foto-acoes">
          <button type="button" class="botao botao-secundario" disabled={!foto || ocupado !== null || !ia} onClick={() => void comIa()}>
            <Icone nome="ia" />Ler com {nomeIa}
          </button>
          <button type="button" class="botao botao-principal" disabled={!algumCampo || ocupado !== null} onClick={preencher}>
            Preencher
          </button>
        </div>

        {foto && cantos && (
          <>
            <AjusteCantos foto={foto} cantos={cantos} aoMover={setCantos} aoSoltar={(q) => void reler(q)} />
            <p class="nota">Se algum número saiu errado, arraste os quatro cantos até as bordas do visor: o app lê de novo.</p>
          </>
        )}
        {res?.visor && <VisorEndireitado visor={res.visor} />}
      </div>
    </Folha>
  );
}
