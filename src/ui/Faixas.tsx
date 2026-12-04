import { PERFIS_PADRAO, type Faixa, type Perfil } from '../core/perfis';
import type { Config } from './config';
import { Cartao, fmt, lerNumero } from './campos';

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
  const restaurar = (id: string) =>
    set({ perfis: cfg.perfis.map((p) => (p.id === id ? PERFIS_PADRAO.find((x) => x.id === id)! : p)) });

  return (
    <>
      <p class="nota">As faixas abaixo definem o que é baixo, normal e alto no diagnóstico. Mude conforme a sua experiência ou o manual do fabricante. Fica salvo neste celular.</p>
      {cfg.perfis.map((p) => (
        <Cartao titulo={p.nome}>
          {CAMPOS.map(({ k, nome }) => {
            const f = p[k] as Faixa | null;
            if (f === null) return null;
            return (
              <div class="faixa-linha">
                <span>{nome}</span>
                <input type="text" inputMode="decimal" value={fmt(f[0])} onChange={(e) => mudar(p.id, k, 0, (e.target as HTMLInputElement).value)} />
                <span>a</span>
                <input type="text" inputMode="decimal" value={fmt(f[1])} onChange={(e) => mudar(p.id, k, 1, (e.target as HTMLInputElement).value)} />
              </div>
            );
          })}
          <button type="button" class="link" onClick={() => restaurar(p.id)}>Voltar ao padrão</button>
        </Cartao>
      ))}
    </>
  );
}
