/**
 * Abertura do simulador em Vulkan, usada pela escolha da tela cheia. So abre no APK que desenha a mesma versao
 * de cena, com GPU compativel; sem isso, o Canvas 2D continua valendo e a tela diz o motivo.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { AcessoriosComerciais, CircuitDiagramState } from '../../../core/simulador';
import { useTemaCanvas } from '../canvas/RefrigerationCanvas';
import { pedidoDoSimulador } from './cenaVulkan';
import { useApkInstalado } from '../../../atualizacao/apkInstalado';
import { criarInteracaoVulkan } from './inspecaoVulkan';
import { aplicarEscolha, pedidoEmEscala, type EscalaVulkan } from './pedidoEscala';
import {
  abrirInspecaoVulkan, abrirSimuladorVulkan, atualizarSimuladorVulkan, fecharPocVulkan, mostrarCartaoVulkan,
  situacaoSimuladorVulkan, useMotorSimulador, type SituacaoSimuladorVulkan,
} from './ponteVulkan';

interface Props {
  estado: CircuitDiagramState;
  acessorios: AcessoriosComerciais | null;
  titulo: string;
  /** Modo "Explicar ao Cliente": o cartão da peça mostra só o texto simples. */
  cliente: boolean;
  /** Montagem com medidas: abre o circuito em escala, com o compressor escolhido. Nulo = circuito sem escala. */
  escala?: EscalaVulkan | null;
  aoMudar: (aberta: boolean) => void;
}

export interface AberturaVulkan {
  readonly situacao: SituacaoSimuladorVulkan;
  /** Número do APK instalado (0 quando não se sabe). */
  readonly apk: number;
  readonly abrindo: boolean;
  readonly aberta: boolean;
  /** Por que a última abertura terminou; vazio sem falha. */
  readonly falha: string;
  readonly abrir: () => Promise<void>;
}

export function useAberturaVulkan({ estado, acessorios, titulo, cliente, escala = null, aoMudar }: Props): AberturaVulkan {
  const motor = useMotorSimulador();
  const apk = useApkInstalado();
  const [falha, definirFalha] = useState('');
  const [abrindo, definirAbrindo] = useState(false);
  const [aberta, definirAberta] = useState(false);
  const tema = useTemaCanvas();
  const vivo = useRef(true);
  // Os toques chegam depois de aberta: leem sempre a montagem atual.
  const atual = { estado, acessorios, tema, cliente, escala: escala?.compressor ?? null, tamanho: escala?.tamanho ?? 1 };
  const montagem = useRef(atual);
  montagem.current = atual;
  const escalaAtual = useRef(escala);
  escalaAtual.current = escala;
  const compressorEmEscala = escala?.compressor ?? null;
  const pecas = escala?.pecas ?? null;
  const tamanhoEmEscala = escala?.tamanho ?? 1;
  const pedido = () => (escala && acessorios
    ? pedidoEmEscala(estado, acessorios, escala, titulo, window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    : pedidoDoSimulador(estado, acessorios, tema, titulo));
  const interacao = useRef(criarInteracaoVulkan(() => montagem.current, {
    cartao: (c) => void mostrarCartaoVulkan(c),
    inspecao: (p) => void abrirInspecaoVulkan(p),
  }));

  useEffect(() => {
    vivo.current = true;
    return () => {
      vivo.current = false;
      void fecharPocVulkan();
    };
  }, []);

  // Com a tela aberta, o que mudar na montagem, no cenário, nas peças, no título ou no tema vai para o motor.
  useEffect(() => {
    if (!aberta) return;
    try {
      void atualizarSimuladorVulkan(pedido());
      interacao.current.aoMudar();
    } catch {
      // A cena nova não coube no formato: fica a anterior.
    }
  }, [aberta, estado, acessorios, tema, titulo, compressorEmEscala, tamanhoEmEscala, pecas]);

  const abrir = async () => {
    definirFalha('');
    definirAbrindo(true);
    aoMudar(true);
    let r = { aberta: false, motivo: 'cena_nao_montada' };
    try {
      interacao.current.aoAbrir();
      r = await abrirSimuladorVulkan(pedido(), (motivo) => {
        if (!vivo.current) return;
        definirAberta(false);
        definirFalha(motivo);
        aoMudar(false);
      }, (e) => {
        try {
          if (e.type !== 'choice') interacao.current.aoEvento(e);
          else if (escalaAtual.current) aplicarEscolha(escalaAtual.current, e.menu ?? '', e.option ?? '');
        } catch {
          // Um toque que não se resolve não derruba a tela: o desenho continua.
        }
      });
    } catch (e) {
      // A cena nao coube no formato: fica o Canvas 2D, com o motivo na tela.
      r = { aberta: false, motivo: `cena_nao_montada: ${e instanceof Error ? e.message : String(e)}` };
    }
    // Saiu da aba enquanto abria: o fechar do desmonte pode ter chegado antes do pedido de abrir.
    if (!vivo.current) {
      if (r.aberta) void fecharPocVulkan();
      return;
    }
    definirAbrindo(false);
    definirAberta(r.aberta);
    if (!r.aberta) {
      definirFalha(r.motivo);
      aoMudar(false);
    }
  };

  return { situacao: situacaoSimuladorVulkan(motor, apk), apk, abrindo, aberta, falha, abrir };
}
