/** Entrega a planilha: compartilhar (Android), baixar (navegador) ou copiar, nessa ordem. */
export async function entregarCsv(texto: string, nome: string, titulo: string): Promise<string> {
  const arquivo = new File([texto], nome, { type: 'text/csv' });
  try {
    if (navigator.canShare?.({ files: [arquivo] })) { await navigator.share({ files: [arquivo], title: titulo }); return 'CSV pronto para enviar ou salvar.'; }
  } catch (e) { if ((e as Error).name === 'AbortError') return ''; }
  try {
    const url = URL.createObjectURL(arquivo);
    Object.assign(document.createElement('a'), { href: url, download: nome }).click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    return `Arquivo ${nome} baixado.`;
  } catch { /* sem download */ }
  try { await navigator.clipboard.writeText(texto); return 'CSV copiado.'; } catch { return 'Não deu para exportar neste celular.'; }
}
