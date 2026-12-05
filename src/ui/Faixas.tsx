import { PERFIS_PADRAO, nomePerfil, type Faixa, type Perfil } from '../core/perfis';
import type { Config } from './config';
import { fmt, lerNumero } from './campos';
import { Expansivel } from './comp/Expansivel';
import { TempAmbiente } from './comp/TempAmbiente';

const CAMPOS: { k: keyof Perfil; nome: string }[] = [
  { k: 'saEvap', nome: 'SA do evaporador (K)' },
  { k: 'saTotal', nome: 'SA total no compressor (K)' },
  { k: 'sr', nome: 'Sub-resfriamento (K)' },
  { k: 'dtd', nome: 'DTD: ar − evaporação (K)' },
  { k: 'ctoa', nome: 'CTOA: condensação − ar (K)' },
  { k: 'dtAr', nome: 'Queda de temp. do ar (K)' },
];

export function Faixas({ cfg, set }: { cfg: Config; set: (m: Partial<Config>) => void }) {
  const mudar = (id: string, k: keyof Perfil, i: 0 | 1, v: string) => {
    const n = lerNumero(v);
    set({
      perfis: cfg.perfis.map((p) => {
        if (p.id !== id) return p;
        const atual = (p[k] as Faixa | null) ?? [0, 0];
        const nova: Faixa = [...atual] as Faixa;
        nova[i] = n ?? 0;
        return { ...p, [k]: nova };
      }),
    });
  };
  const mudarTemp = (id: string, tAmbiente: Faixa) => set({ perfis: cfg.perfis.map((p) => (p.id === id ? { ...p, tAmbiente } : p)) });
  const restaurar = (id: string) =>
    set({ perfis: cfg.perfis.map((p) => (p.id === id ? PERFIS_PADRAO.find((x) => x.id === id)! : p)) });

  // O perfil em uso aparece primeiro e já aberto.
  const ordem = [...cfg.perfis].sort((a, b) => Number(b.id === cfg.perfil) - Number(a.id === cfg.perfil));

  return (
    <>
      <h2 class="secao-titulo">Faixas de referência</h2>
      <p class="nota ajuda">Definem o que é baixo, normal e alto no diagnóstico. Mude conforme a sua experiência ou o manual do fabricante. Fica salvo neste celular.</p>
      {ordem.map((p) => (
        <Expansivel classe="cartao" titulo={nomePerfil(p)} resumo={p.id === cfg.perfil ? 'em uso' : undefined} aberto={p.id === cfg.perfil}>
          <TempAmbiente perfil={p} aoMudar={(f) => mudarTemp(p.id, f)} />
          {CAMPOS.map(({ k, nome }) => {
            const f = p[k] as Faixa | null;
            if (f === null) return null;
            return (
              <div class="faixa-linha" role="group" aria-label={nome}>
                <span>{nome}</span>
                <input type="text" inputMode="decimal" aria-label={`${nome}, mínimo`} value={fmt(f[0])} onChange={(e) => mudar(p.id, k, 0, (e.target as HTMLInputElement).value)} />
                <span aria-hidden="true">a</span>
                <input type="text" inputMode="decimal" aria-label={`${nome}, máximo`} value={fmt(f[1])} onChange={(e) => mudar(p.id, k, 1, (e.target as HTMLInputElement).value)} />
              </div>
            );
          })}
          <button type="button" class="botao botao-texto" onClick={() => restaurar(p.id)}>Voltar ao padrão</button>
        </Expansivel>
      ))}
    </>
  );
}
