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

export function useAberturaVulkan({ estado, acessorios, titulo, cliente, aoMudar }: Props): AberturaVulkan {
  const motor = useMotorSimulador();
  const apk = useApkInstalado();
  const [falha, definirFalha] = useState('');
  const [abrindo, definirAbrindo] = useState(false);
  const [aberta, definirAberta] = useState(false);
  const tema = useTemaCanvas();
  const vivo = useRef(true);
  // Os toques chegam depois de aberta: leem sempre a montagem atual.
  const montagem = useRef({ estado, acessorios, tema, cliente });
  montagem.current = { estado, acessorios, tema, cliente };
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

  // Com a tela aberta, o que mudar na montagem, no cenário, no título ou no tema vai para o motor.
  useEffect(() => {
    if (!aberta) return;
    try {
      void atualizarSimuladorVulkan(pedidoDoSimulador(estado, acessorios, tema, titulo));
      interacao.current.aoMudar();
    } catch {
      // A cena nova não coube no formato: fica a anterior.
    }
  }, [aberta, estado, acessorios, tema, titulo]);

  const abrir = async () => {
    definirFalha('');
    definirAbrindo(true);
    aoMudar(true);
    let r = { aberta: false, motivo: 'cena_nao_montada' };
    try {
      const pedido = pedidoDoSimulador(estado, acessorios, tema, titulo);
      interacao.current.aoAbrir();
      r = await abrirSimuladorVulkan(pedido, (motivo) => {
        if (!vivo.current) return;
        definirAberta(false);
        definirFalha(motivo);
        aoMudar(false);
      }, (e) => {
        try {
          interacao.current.aoEvento(e);
        } catch {
          // Um toque que não se resolve não derruba a tela: o desenho continua.
        }
      });
    } catch {
      // A cena nao coube no formato: fica o Canvas 2D, com o motivo na tela.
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
