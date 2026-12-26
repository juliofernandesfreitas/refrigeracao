/** Canvas da tela em escala: tamanho, laço de quadros, toque, pinça e arrasto. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { criarCamadaTela } from './camadaTela';
import { IMAGENS_MTZ80, carregarImagensCena } from './imagens';
import { MecanismoMtz80 } from './mtz80/MecanismoMtz80';
import { TelaEscala, type ConfigEscala } from './telaEscala';
import { dedoNaTela } from './vistaEscala';
import type { TelaDeitada } from './telaDeitada';

/** Teto de pixels do canvas: acima disto o olho não vê diferença e o celular esquenta. */
const PIXELS_MAX = 3_400_000;

interface Props {
  tela: TelaDeitada;
  cfg: ConfigEscala;
  foco: string | null;
  /** Fração da largura coberta à direita pela ficha. */
  coberto: number;
  /** Para o desenho (a tela do Vulkan está por cima). */
  suspenso: boolean;
  semAnimacao: boolean;
  aoTocar: (id: string | null) => void;
  /** Avisa quando sai do circuito inteiro (ou volta), por toque, pinça ou arrasto. */
  aoAproximar: (perto: boolean) => void;
  aoPrepararTela: (t: TelaEscala | null) => void;
  aoAvisar: (texto: string) => void;
}

export function PalcoEscala({ tela, cfg, foco, coberto, suspenso, semAnimacao, aoTocar, aoAproximar, aoPrepararTela, aoAvisar }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [motor, definirMotor] = useState<TelaEscala | null>(null);
  const [falhou, definirFalhou] = useState(false);
  const atual = useRef({ tela, aoTocar, aoAproximar, aoAvisar, aoPrepararTela });
  atual.current = { tela, aoTocar, aoAproximar, aoAvisar, aoPrepararTela };
  const inicial = useRef({ cfg, semAnimacao });

  // As imagens da cena abrem primeiro; o mecanismo entra depois, sem recomeçar nada
  useEffect(() => {
    let vivo = true, mecanismo: MecanismoMtz80 | null = null;
    void (async () => {
      let t: TelaEscala;
      try {
        t = new TelaEscala(await carregarImagensCena(), criarCamadaTela);
      } catch {
        if (vivo) definirFalhou(true);
        return;
      }
      if (!vivo) return;
      t.semAnimacao = inicial.current.semAnimacao;
      t.configurar(inicial.current.cfg);
      definirMotor(t);
      atual.current.aoPrepararTela(t);
      try {
        const m = await MecanismoMtz80.criar(IMAGENS_MTZ80);
        if (!vivo) { m.liberar(); return; }
        mecanismo = m;
        t.definirMecanismo(m);
      } catch {
        if (vivo) atual.current.aoAvisar('Este aparelho não abriu o compressor animado. Ele aparece parado; o resto do circuito continua.');
      }
    })();
    return () => { vivo = false; mecanismo?.liberar(); atual.current.aoPrepararTela(null); };
  }, []);

  useEffect(() => { motor?.configurar(cfg); }, [motor, cfg]);
  useEffect(() => {
    if (!motor) return;
    motor.definirCoberto(coberto);
    motor.focar(foco);
  }, [motor, foco, coberto, cfg.compressor]);

  useEffect(() => {
    const c = canvas.current;
    if (!motor || !c) return;
    const dpr = Math.min(window.devicePixelRatio || 1, Math.sqrt(PIXELS_MAX / (tela.w * tela.h)));
    c.width = Math.round(tela.w * dpr);
    c.height = Math.round(tela.h * dpr);
    motor.redimensionar(c.width, c.height, dpr);
    motor.focar(foco);
  }, [motor, tela.w, tela.h]);

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d', { alpha: false });
    if (!motor || !ctx || suspenso) return;
    let id = 0, antes = 0, perto = false;
    const quadro = (agora: number) => {
      id = requestAnimationFrame(quadro);
      const dt = antes ? (agora - antes) / 1000 : 0;
      antes = agora;
      motor.avancar(dt);
      motor.desenhar(ctx);
      if (motor.vistaAlvo.zoom > 1.02 !== perto) { perto = !perto; atual.current.aoAproximar(perto); }
    };
    id = requestAnimationFrame(quadro);
    // A fonte do app pode chegar depois do primeiro quadro
    void document.fonts?.ready.then(() => motor.invalidar());
    return () => cancelAnimationFrame(id);
  }, [motor, suspenso]);

  // Gestos: um dedo arrasta (com zoom), dois aproximam, toque curto escolhe a peça
  useEffect(() => {
    const c = canvas.current;
    if (!motor || !c) return;
    const dedos = new Map<number, { x: number; y: number }>();
    let andou = 0, inicio = 0, eraPinca = false;
    const ponto = (e: PointerEvent) => {
      const t = atual.current.tela, p = dedoNaTela(e.clientX, e.clientY, t.janelaW, t.girada), k = c.width / t.w;
      return { x: p.x * k, y: p.y * k };
    };
    const descer = (e: PointerEvent) => {
      if (dedos.size === 0) { andou = 0; inicio = performance.now(); eraPinca = false; }
      dedos.set(e.pointerId, ponto(e));
      if (dedos.size > 1) eraPinca = true;
      motor.gestoAtivo = true;
      try { c.setPointerCapture(e.pointerId); } catch { /* o dedo já saiu */ }
    };
    const mover = (e: PointerEvent) => {
      const antes = dedos.get(e.pointerId);
      if (!antes) return;
      const p = ponto(e);
      const dx = p.x - antes.x, dy = p.y - antes.y;
      if (dedos.size >= 2) {
        const outro = [...dedos].find(([id]) => id !== e.pointerId)![1];
        const d0 = Math.hypot(antes.x - outro.x, antes.y - outro.y), d1 = Math.hypot(p.x - outro.x, p.y - outro.y);
        if (d0 > 8) motor.pincar(d1 / d0, (p.x + outro.x) / 2, (p.y + outro.y) / 2);
        motor.arrastar(dx / 2, dy / 2);
      } else {
        andou += Math.hypot(dx, dy) * (atual.current.tela.w / c.width);
        if (andou > 8) motor.arrastar(dx, dy);
      }
      dedos.set(e.pointerId, p);
    };
    const subir = (e: PointerEvent) => {
      const p = dedos.get(e.pointerId);
      dedos.delete(e.pointerId);
      if (dedos.size > 0) return;
      motor.gestoAtivo = false;
      if (p && e.type === 'pointerup' && !eraPinca && andou <= 8 && performance.now() - inicio < 600) atual.current.aoTocar(motor.alvoEm(p.x, p.y));
    };
    const roda = (e: WheelEvent) => {
      e.preventDefault();
      const t = atual.current.tela, p = dedoNaTela(e.clientX, e.clientY, t.janelaW, t.girada), k = c.width / t.w;
      motor.pincar(Math.exp(-e.deltaY * 0.0015), p.x * k, p.y * k);
    };
    c.addEventListener('pointerdown', descer);
    c.addEventListener('pointermove', mover);
    c.addEventListener('pointerup', subir);
    c.addEventListener('pointercancel', subir);
    c.addEventListener('wheel', roda, { passive: false });
    return () => {
      c.removeEventListener('pointerdown', descer);
      c.removeEventListener('pointermove', mover);
      c.removeEventListener('pointerup', subir);
      c.removeEventListener('pointercancel', subir);
      c.removeEventListener('wheel', roda);
    };
  }, [motor]);

  return (
    <>
      <canvas ref={canvas} class="tc-canvas" role="img" aria-label="Circuito frigorífico em escala. Toque numa peça para aproximar." />
      {!motor && <p class="tc-carregando" role="status">{falhou ? 'Não foi possível abrir as imagens. Saia e abra de novo.' : 'Preparando o circuito…'}</p>}
    </>
  );
}
