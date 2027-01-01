import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ nativo: true, plugin: true, writeFile: vi.fn(), requestPermissions: vi.fn() }));
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => m.nativo, isPluginAvailable: () => m.plugin } }));
vi.mock('@capacitor/filesystem', () => ({ Directory: { Documents: 'DOCUMENTS' }, Filesystem: m }));

import { salvarPdf } from '../src/ui/relatorio/salvarPdf';

globalThis.FileReader = class {
  result = ''; onload = () => {}; onerror = () => {};
  readAsDataURL(b: Blob) { void b.text().then((t) => { this.result = `data:application/pdf;base64,${btoa(t)}`; this.onload(); }); }
} as unknown as typeof FileReader;

const pdf = () => new Blob(['pdf'], { type: 'application/pdf' });

describe('salvar o relatório no APK', () => {
  beforeEach(() => { m.plugin = true; m.writeFile.mockReset(); });
  it('grava em Documentos/Relatórios, criando a pasta', async () => {
    expect(await salvarPdf(pdf(), 'r.pdf', 't')).toBe('Salvo em Documentos › Relatórios › r.pdf');
    expect(m.writeFile).toHaveBeenCalledWith({ path: 'Relatórios/r.pdf', data: btoa('pdf'), directory: 'DOCUMENTS', recursive: true });
  });
  it('APK sem o plugin pede o novo; falha ao gravar é avisada', async () => {
    m.plugin = false;
    expect(await salvarPdf(pdf(), 'r.pdf', 't')).toContain('APK mais novo');
    m.plugin = true;
    m.writeFile.mockRejectedValue(new Error('x'));
    expect(await salvarPdf(pdf(), 'r.pdf', 't')).toContain('Não deu para salvar');
  });
});
