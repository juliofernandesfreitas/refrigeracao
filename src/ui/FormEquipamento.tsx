import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { fluido } from '../core/saturacao';
import { nomePerfil } from '../core/perfis';
import type { Config } from './config';
import { BuscaFluido } from './comp/BuscaFluido';
import { Folha } from './comp/Folha';
import { Icone } from './comp/Icone';
import { lerNumero } from './campos';
import {
  UNIDADES_CAPACIDADE, acharCliente, cargaEmGramas, type Cadastro, type Equipamento, type NovoEquipamento, type UnidadeCapacidade,
} from './cadastro';

const TENSOES = ['127 V', '220 V mono', '220 V tri', '380 V tri', '440 V tri'];

/** Lê QR Code ou código de barras de uma foto, quando o WebView tem o leitor; devolve o texto lido ou null. */
export async function lerCodigoDaFoto(arquivo: File): Promise<string | null> {
  const Leitor = (globalThis as { BarcodeDetector?: new (o?: unknown) => { detect(i: ImageBitmap): Promise<{ rawValue: string }[]> } }).BarcodeDetector;
  if (!Leitor) return null;
  try {
    const achados = await new Leitor().detect(await createImageBitmap(arquivo));
    return achados[0]?.rawValue ?? null;
  } catch { return null; }
}

export const temLeitorDeCodigo = () => typeof (globalThis as { BarcodeDetector?: unknown }).BarcodeDetector !== 'undefined';

interface Estado {
  cliente: string; telefone: string; endereco: string; local: string; marca: string; modelo: string; serie: string;
  perfil: string; fluido: string; carga: string; cargaUnidade: 'g' | 'kg'; tensao: string; capacidade: string;
  capacidadeUnidade: UnidadeCapacidade; obs: string;
}

function inicial(cadastro: Cadastro, e: Equipamento | undefined, cfg: Config): Estado {
  const cli = acharCliente(cadastro, e?.clienteId);
  const kg = e?.cargaG != null && e.cargaG >= 1000;
  return {
    cliente: cli?.nome ?? '', telefone: cli?.telefone ?? '', endereco: cli?.endereco ?? '',
    local: e?.local ?? '', marca: e?.marca ?? '', modelo: e?.modelo ?? '', serie: e?.serie ?? '',
    perfil: e?.perfil || cfg.perfil, fluido: e?.fluido || cfg.fluido,
    carga: e?.cargaG != null ? String(kg ? e.cargaG / 1000 : e.cargaG).replace('.', ',') : '', cargaUnidade: kg ? 'kg' : 'g',
    tensao: e?.tensao ?? '', capacidade: e?.capacidade != null ? String(e.capacidade).replace('.', ',') : '',
    capacidadeUnidade: e?.capacidadeUnidade ?? 'btuh', obs: e?.obs ?? '',
  };
}

interface Props {
  aberta: boolean;
  aoFechar: () => void;
  cfg: Config;
  cadastro: Cadastro;
  /** Aparelho em edição; sem ele, é um cadastro novo (já com o fluido e o sistema do Diagnóstico de agora). */
  equipamento?: Equipamento;
  aoSalvar: (dados: NovoEquipamento, idExistente: string | null) => void;
}

/** Folha com a ficha cadastral completa: cliente, local, identificação, dados de placa e observações técnicas. */
export function FolhaEquipamento({ aberta, aoFechar, cfg, cadastro, equipamento, aoSalvar }: Props) {
  const [f, setF] = useState<Estado>(() => inicial(cadastro, equipamento, cfg));
  const [aviso, setAviso] = useState('');
  const foto = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => { if (aberta) { setF(inicial(cadastro, equipamento, cfg)); setAviso(''); } }, [aberta, equipamento?.id]);
  const campo = (k: keyof Estado) => (e: Event) => setF((x) => ({ ...x, [k]: (e.currentTarget as HTMLInputElement).value }));
  const rotuloFluido = (() => { try { return fluido(f.fluido).rotulo; } catch { return f.fluido; } })();
  const preenchido = [f.cliente, f.local, f.marca, f.modelo, f.serie].some((v) => v.trim() !== '');

  const salvar = () => {
    const cap = lerNumero(f.capacidade);
    aoSalvar({
      cliente: f.cliente, telefone: f.telefone, endereco: f.endereco, local: f.local, marca: f.marca, modelo: f.modelo, serie: f.serie,
      perfil: f.perfil, fluido: f.fluido, cargaG: cargaEmGramas(f.carga, f.cargaUnidade), tensao: f.tensao,
      capacidade: cap !== undefined && cap > 0 ? cap : null, capacidadeUnidade: f.capacidadeUnidade, obs: f.obs,
    }, equipamento?.id ?? null);
  };

  const lerQr = async (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const arq = input.files?.[0];
    input.value = '';
    if (!arq) return;
    const texto = await lerCodigoDaFoto(arq);
    if (texto) { setF((x) => ({ ...x, serie: texto })); setAviso('Código lido.'); } else setAviso('Não achei um QR Code nessa foto. Digite o número da etiqueta.');
  };

  return (
    <Folha aberta={aberta} titulo={equipamento ? 'Editar equipamento' : 'Novo equipamento'} aoFechar={aoFechar} rotuloFechar="Cancelar">
      <h3 class="form-grupo">Cliente e local</h3>
      <label class="campo-livre">
        <span class="campo-rotulo">Cliente</span>
        <input type="text" list="clientes-lista-form" value={f.cliente} autocomplete="off" placeholder="Ex.: Padaria Central" onInput={campo('cliente')} />
      </label>
      <datalist id="clientes-lista-form">{cadastro.clientes.map((c) => <option value={c.nome} />)}</datalist>
      <div class="campos-duplos">
        <label class="campo-livre">
          <span class="campo-rotulo">Telefone</span>
          <input type="tel" value={f.telefone} autocomplete="off" onInput={campo('telefone')} />
        </label>
        <label class="campo-livre">
          <span class="campo-rotulo">Local ou ambiente</span>
          <input type="text" value={f.local} autocomplete="off" placeholder="Ex.: câmara 2" onInput={campo('local')} />
        </label>
      </div>
      <label class="campo-livre">
        <span class="campo-rotulo">Endereço</span>
        <input type="text" value={f.endereco} autocomplete="off" onInput={campo('endereco')} />
      </label>

      <h3 class="form-grupo">Identificação</h3>
      <div class="campos-duplos">
        <label class="campo-livre">
          <span class="campo-rotulo">Marca</span>
          <input type="text" value={f.marca} autocomplete="off" onInput={campo('marca')} />
        </label>
        <label class="campo-livre">
          <span class="campo-rotulo">Modelo</span>
          <input type="text" value={f.modelo} autocomplete="off" onInput={campo('modelo')} />
        </label>
      </div>
      <label class="campo-livre">
        <span class="campo-rotulo">Número de série, tag ou QR Code</span>
        <span class="campo-com-botao">
          <input type="text" value={f.serie} autocomplete="off" onInput={campo('serie')} />
          {temLeitorDeCodigo() && (
            <button type="button" class="botao botao-secundario" onClick={() => foto.current?.click()}><Icone nome="camera" />QR</button>
          )}
        </span>
      </label>
      <input ref={foto} type="file" accept="image/*" capture="environment" class="so-leitor" onChange={lerQr} />
      {aviso && <p class="nota ajuda" role="status">{aviso}</p>}

      <h3 class="form-grupo">Dados de placa</h3>
      <label class="campo-livre">
        <span class="campo-rotulo">Tipo de sistema</span>
        <select value={f.perfil} onChange={(e) => setF((x) => ({ ...x, perfil: (e.currentTarget as HTMLSelectElement).value }))}>
          {cfg.perfis.map((p) => <option value={p.id}>{nomePerfil(p)}</option>)}
        </select>
      </label>
      <p class="campo-rotulo">Fluido refrigerante: <strong>{rotuloFluido}</strong></p>
      <BuscaFluido valor={f.fluido} aoEscolher={(id) => setF((x) => ({ ...x, fluido: id }))} rotulo="Trocar fluido" />
      <div class="campos-duplos">
        <label class="campo-livre">
          <span class="campo-rotulo">Carga nominal</span>
          <span class="campo-com-botao">
            <input type="text" inputMode="decimal" value={f.carga} autocomplete="off" onInput={campo('carga')} />
            <select value={f.cargaUnidade} aria-label="Unidade da carga" onChange={(e) => setF((x) => ({ ...x, cargaUnidade: (e.currentTarget as HTMLSelectElement).value as 'g' | 'kg' }))}>
              <option value="g">g</option><option value="kg">kg</option>
            </select>
          </span>
        </label>
        <label class="campo-livre">
          <span class="campo-rotulo">Tensão</span>
          <input type="text" list="tensoes-lista" value={f.tensao} autocomplete="off" placeholder="220 V mono" onInput={campo('tensao')} />
          <datalist id="tensoes-lista">{TENSOES.map((t) => <option value={t} />)}</datalist>
        </label>
      </div>
      <label class="campo-livre">
        <span class="campo-rotulo">Capacidade</span>
        <span class="campo-com-botao">
          <input type="text" inputMode="decimal" value={f.capacidade} autocomplete="off" placeholder="Ex.: 12000" onInput={campo('capacidade')} />
          <select value={f.capacidadeUnidade} aria-label="Unidade da capacidade" onChange={(e) => setF((x) => ({ ...x, capacidadeUnidade: (e.currentTarget as HTMLSelectElement).value as UnidadeCapacidade }))}>
            {UNIDADES_CAPACIDADE.map((u) => <option value={u.id}>{u.rotulo}</option>)}
          </select>
        </span>
      </label>

      <h3 class="form-grupo">Observações técnicas</h3>
      <label class="campo-livre">
        <textarea rows={3} value={f.obs} placeholder="Reparos anteriores, acesso, peculiaridades" onInput={(e) => setF((x) => ({ ...x, obs: (e.currentTarget as HTMLTextAreaElement).value }))} />
      </label>
      <div class="dados-acoes">
        <button type="button" class="botao botao-principal" disabled={!preenchido} onClick={salvar}>{equipamento ? 'Salvar alterações' : 'Cadastrar equipamento'}</button>
      </div>
      {!preenchido && <p class="nota ajuda">Preencha ao menos o cliente, o local, a marca, o modelo ou a série.</p>}
    </Folha>
  );
}
