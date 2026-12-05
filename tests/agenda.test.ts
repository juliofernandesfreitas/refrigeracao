import { describe, expect, it } from 'vitest';
import {
  CHAVE_AGENDA, apagarVisita, diaDe, duracao, guardarVisita, horaDe, instanteDe, lerAgenda, linkMaps, linkWaze, mesclarAgenda,
  minutosEntre, moverVisita, novaVisita, proximaOrdem, resumoDoDia, situacao, somarDias, tempoNoLocal, textoDoDia, visitasDoDia,
  type Visita,
} from '../src/ui/agenda';
import { montarBackup, restaurarBackup } from '../src/ui/backup';

/** Hora local do dia 5/12/2026 em ISO. */
const h = (hora: string, dia = '2026-12-05') => instanteDe(dia, hora)!;

function v(id: string, ordem: number, extra: Partial<Visita> = {}): Visita {
  return {
    id, dia: '2026-12-05', ordem, cliente: `Cliente ${id}`, endereco: '', servico: '', hora: '', obs: '',
    chegada: null, saida: null, criado: '2026-12-05T10:00:00.000Z', atualizado: '2026-12-05T10:00:00.000Z', ...extra,
  };
}

function armazenamento(inicial: Record<string, string>) {
  const m = new Map(Object.entries(inicial));
  return {
    get length() { return m.size; },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, val: string) => { m.set(k, val); },
  };
}

describe('agenda do dia', () => {
  it('lê só o que é visita e descarta horas inválidas', () => {
    const l = lerAgenda(JSON.stringify([
      v('a', 1, { chegada: 'lixo', hora: '9h' }),
      { id: 'sem-dia' },
      { id: 'b', dia: '05/12/2026' },
      null,
    ]));
    expect(l.map((x) => x.id)).toEqual(['a']);
    expect(l[0].chegada).toBeNull();
    expect(l[0].hora).toBe('');
    expect(lerAgenda('não é json')).toEqual([]);
    expect(lerAgenda(null)).toEqual([]);
  });

  it('separa por dia, na ordem da rota, e a nova entra no fim', () => {
    const l = [v('c', 3), v('a', 1), v('x', 1, { dia: '2026-12-06' }), v('b', 2)];
    expect(visitasDoDia(l, '2026-12-05').map((x) => x.id)).toEqual(['a', 'b', 'c']);
    expect(proximaOrdem(l, '2026-12-05')).toBe(4);
    expect(proximaOrdem(l, '2026-12-07')).toBe(1);
  });

  it('sobe e desce na rota sem mexer nas outras do dia ou de outro dia', () => {
    const l = [v('a', 1), v('b', 2), v('c', 3), v('x', 1, { dia: '2026-12-06' })];
    const m = moverVisita(l, 'c', -1, new Date('2026-12-05T12:00:00Z'));
    expect(visitasDoDia(m, '2026-12-05').map((x) => x.id)).toEqual(['a', 'c', 'b']);
    expect(m.find((x) => x.id === 'a')!.atualizado).toBe(l[0].atualizado);
    expect(m.find((x) => x.id === 'x')).toEqual(l[3]);
    expect(moverVisita(l, 'a', -1)).toEqual(l);
    expect(moverVisita(l, 'c', 1)).toEqual(l);
  });

  it('guarda, troca e apaga pelo id', () => {
    const l = guardarVisita([v('a', 1)], v('b', 2));
    expect(guardarVisita(l, { ...v('a', 1), cliente: 'Padaria' }).find((x) => x.id === 'a')!.cliente).toBe('Padaria');
    expect(apagarVisita(l, 'a').map((x) => x.id)).toEqual(['b']);
    const n = novaVisita('2026-12-05', 4);
    expect(n.dia).toBe('2026-12-05');
    expect(situacao(n)).toBe('pendente');
  });

  it('situação e tempo no local, contando até agora enquanto está lá', () => {
    const lá = v('a', 1, { chegada: h('09:10') });
    expect(situacao(lá)).toBe('no-local');
    expect(tempoNoLocal(lá, new Date(h('09:55')))).toBe(45);
    const feita = { ...lá, saida: h('10:40') };
    expect(situacao(feita)).toBe('feita');
    expect(tempoNoLocal(feita, new Date(h('15:00')))).toBe(90);
    expect(minutosEntre(h('10:00'), h('09:00'))).toBeNull();
  });

  it('escreve a duração como no campo', () => {
    expect(duracao(0)).toBe('0 min');
    expect(duracao(45)).toBe('45 min');
    expect(duracao(60)).toBe('1 h');
    expect(duracao(125)).toBe('2 h 05 min');
    expect(duracao(null)).toBe('');
  });

  it('horas pela hora do celular, e de um dia para o outro', () => {
    expect(horaDe(h('07:05'))).toBe('07:05');
    expect(instanteDe('2026-12-05', '')).toBeNull();
    expect(instanteDe('2026-12-05', '25:00')).toBeNull();
    expect(somarDias('2026-12-31', 1)).toBe('2027-01-01');
    expect(somarDias('2026-03-01', -1)).toBe('2026-02-28');
    expect(diaDe(new Date(2026, 11, 5, 23, 59))).toBe('2026-12-05');
  });

  it('resumo: feitas, tempo em serviço e entre visitas pela hora real de chegada', () => {
    const dia = [
      v('a', 1, { chegada: h('08:00'), saida: h('09:30') }),
      // Na rota estava em 3º, mas foi atendida em 2º.
      v('b', 3, { chegada: h('10:00'), saida: h('10:45') }),
      v('c', 2, { chegada: h('11:15') }),
      v('d', 4),
    ];
    const r = resumoDoDia(dia);
    expect(r.total).toBe(4);
    expect(r.feitas).toBe(2);
    expect(r.emServico).toBe(135);
    expect(r.entreVisitas).toBe(60);
    expect(horaDe(r.primeiraChegada)).toBe('08:00');
    expect(horaDe(r.ultimaSaida)).toBe('10:45');
    expect(resumoDoDia([])).toMatchObject({ total: 0, feitas: 0, emServico: 0, entreVisitas: 0, primeiraChegada: null });
  });

  it('links do Maps e do Waze com o endereço codificado', () => {
    const end = 'Rua São João, 120 - Centro, Belo Horizonte';
    expect(linkMaps(` ${end} `)).toBe(`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(end)}&travelmode=driving`);
    expect(linkWaze(end)).toBe(`https://waze.com/ul?q=${encodeURIComponent(end)}&navigate=yes`);
    expect(decodeURIComponent(linkWaze(end).split('q=')[1].split('&')[0])).toBe(end);
  });

  it('texto do dia para cobrar: cada cliente com chegada, saída e tempo, e o total', () => {
    const t = textoDoDia('2026-12-05', [
      v('a', 1, { cliente: 'Padaria Central', servico: 'Preventiva split', endereco: 'Rua A, 10', hora: '08:00', chegada: h('08:05'), saida: h('09:35'), obs: 'Trocar filtro' }),
      v('b', 2, { cliente: 'Adega Boa Vista', chegada: h('10:00') }),
      v('c', 3, { cliente: '' }),
    ], new Date(h('10:20')));
    expect(t).toContain('*1. Padaria Central* (combinado 08:00)');
    expect(t).toContain('Chegada 08:05 · saída 09:35 · 1 h 30 min');
    expect(t).toContain('Obs.: Trocar filtro');
    expect(t).toContain('Chegada 10:00 · no local há 20 min');
    expect(t).toContain('*3. Sem nome*');
    expect(t).toContain('Ainda não visitado');
    expect(t).toContain('*Total:* 1 de 3 visitas feitas');
    expect(t).toContain('Em serviço: 1 h 30 min');
    expect(t).toContain('Entre uma visita e outra: 25 min');
  });

  it('a cópia de dados leva a agenda e, ao restaurar, junta com a do outro celular', () => {
    const minha = [v('a', 1, { atualizado: '2026-12-05T12:00:00.000Z', cliente: 'novo' }), v('b', 2)];
    const vinda = [v('a', 1, { atualizado: '2026-12-05T11:00:00.000Z', cliente: 'velho' }), v('c', 3)];
    const outro = armazenamento({ [CHAVE_AGENDA]: JSON.stringify(vinda) });
    const aqui = armazenamento({ [CHAVE_AGENDA]: JSON.stringify(minha) });
    const backup = montarBackup(outro);
    expect(backup.dados[CHAVE_AGENDA]).toBeDefined();
    restaurarBackup(aqui, backup);
    const final = lerAgenda(aqui.getItem(CHAVE_AGENDA));
    expect(final.map((x) => x.id).sort()).toEqual(['a', 'b', 'c']);
    expect(final.find((x) => x.id === 'a')!.cliente).toBe('novo');
    expect(mesclarAgenda([], vinda)).toHaveLength(2);
  });
});
