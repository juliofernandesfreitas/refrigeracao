/**
 * Exportação do diagrama: SVG (o próprio texto), PNG (desenhado num canvas) e PDF (uma página com a imagem JPEG).
 * Sem biblioteca: o PDF é escrito à mão (um objeto de imagem DCTDecode numa página), o que basta para imprimir e arquivar.
 */

export type FormatoExportacao = 'svg' | 'png' | 'pdf';

const enc = new TextEncoder();

/** Nome do arquivo sem acento, espaço nem barra: "diagrama-tc-900e-power-pump-down-115-vac.svg". */
export function nomeDoArquivoDiagrama(partes: string[], formato: FormatoExportacao): string {
  const base = partes.join(' ').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return `diagrama-${base}.${formato}`;
}

export interface PaginaPdf { jpeg: Uint8Array; largura: number; altura: number }

/** Monta um PDF de uma página (A4, retrato ou paisagem) com a imagem JPEG centralizada e ajustada à folha. */
export function montarPdfComJpeg(jpeg: Uint8Array, larguraPx: number, alturaPx: number, titulo = 'Diagrama elétrico'): Uint8Array<ArrayBuffer> {
  return montarPdfDePaginas([{ jpeg, largura: larguraPx, altura: alturaPx }], titulo);
}

/** O mesmo, com uma folha A4 por imagem. */
export function montarPdfDePaginas(paginas: PaginaPdf[], titulo = 'Diagrama elétrico'): Uint8Array<ArrayBuffer> {
  const f = (n: number) => n.toFixed(2);
  const tituloPdf = titulo.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\x20-\x7e]/g, '').replace(/[()\\]/g, '');

  const pedacos: Uint8Array[] = [];
  const offsets: number[] = [];
  let tamanho = 0;
  const empurrar = (b: Uint8Array) => { pedacos.push(b); tamanho += b.length; };
  const texto = (s: string) => empurrar(enc.encode(s));
  const objeto = (n: number, corpo: string | Uint8Array[]) => {
    offsets[n] = tamanho;
    texto(`${n} 0 obj\n`);
    if (typeof corpo === 'string') texto(corpo); else corpo.forEach(empurrar);
    texto('\nendobj\n');
  };
  // Página, imagem e desenho de cada folha. A primeira usa 3, 4 e 5; o 6 é o título; as outras, do 7 em diante.
  const numero = (i: number) => (i === 0 ? 3 : 7 + 3 * (i - 1));

  texto('%PDF-1.4\n%âãÏÓ\n');
  objeto(1, '<< /Type /Catalog /Pages 2 0 R >>');
  objeto(2, `<< /Type /Pages /Kids [${paginas.map((_, i) => `${numero(i)} 0 R`).join(' ')}] /Count ${paginas.length} >>`);
  paginas.forEach(({ jpeg, largura, altura }, i) => {
    const n = numero(i);
    const paisagem = largura > altura * 1.15;
    const [pw, ph] = paisagem ? [842, 595] : [595, 842];
    const margem = 24;
    const k = Math.min((pw - 2 * margem) / largura, (ph - 2 * margem) / altura);
    const w = largura * k, h = altura * k;
    const x = (pw - w) / 2, y = (ph - h) / 2;
    const conteudo = `q ${f(w)} 0 0 ${f(h)} ${f(x)} ${f(y)} cm /Im0 Do Q`;
    objeto(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 ${n + 1} 0 R >> >> /Contents ${n + 2} 0 R >>`);
    objeto(n + 1, [enc.encode(`<< /Type /XObject /Subtype /Image /Width ${largura} /Height ${altura} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`), jpeg, enc.encode('\nendstream')]);
    objeto(n + 2, `<< /Length ${conteudo.length} >>\nstream\n${conteudo}\nendstream`);
    if (i === 0) objeto(6, `<< /Title (${tituloPdf}) /Producer (Refrigeracao) >>`);
  });
  const total = offsets.length;
  const xref = tamanho;
  let tabela = `xref\n0 ${total}\n0000000000 65535 f \n`;
  for (let i = 1; i < total; i++) tabela += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  texto(`${tabela}trailer\n<< /Size ${total} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xref}\n%%EOF\n`);

  const saida = new Uint8Array(tamanho);
  let p = 0;
  for (const b of pedacos) { saida.set(b, p); p += b.length; }
  return saida;
}

function carregarImagem(svg: string): Promise<HTMLImageElement> {
  return new Promise((ok, erro) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => erro(new Error('Não foi possível desenhar o diagrama.'));
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

async function paraCanvas(svg: string, largura: number, altura: number, escala: number): Promise<HTMLCanvasElement> {
  const img = await carregarImagem(svg);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(largura * escala);
  canvas.height = Math.round(altura * escala);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

const comoBlob = (canvas: HTMLCanvasElement, tipo: string, qualidade?: number) =>
  new Promise<Blob>((ok, erro) => canvas.toBlob((b) => (b ? ok(b) : erro(new Error('Falha ao gerar a imagem.'))), tipo, qualidade));

/** Gera o arquivo no formato pedido. PNG e PDF são desenhados em 2× para ficarem nítidos ao ampliar. */
export async function gerarArquivo(svg: string, largura: number, altura: number, formato: FormatoExportacao, titulo: string): Promise<Blob> {
  if (formato === 'svg') return new Blob([svg], { type: 'image/svg+xml' });
  const canvas = await paraCanvas(svg, largura, altura, 2);
  if (formato === 'png') return comoBlob(canvas, 'image/png');
  const jpeg = new Uint8Array(await (await comoBlob(canvas, 'image/jpeg', 0.92)).arrayBuffer());
  return new Blob([montarPdfComJpeg(jpeg, canvas.width, canvas.height, titulo)], { type: 'application/pdf' });
}

/** PDF com uma folha por SVG, todas do mesmo tamanho. */
export async function gerarPdfDePaginas(svgs: string[], largura: number, altura: number, titulo: string): Promise<Blob> {
  const paginas: PaginaPdf[] = [];
  for (const svg of svgs) {
    const canvas = await paraCanvas(svg, largura, altura, 2);
    paginas.push({ jpeg: new Uint8Array(await (await comoBlob(canvas, 'image/jpeg', 0.92)).arrayBuffer()), largura: canvas.width, altura: canvas.height });
  }
  return new Blob([montarPdfDePaginas(paginas, titulo)], { type: 'application/pdf' });
}

/** Entrega o arquivo: compartilhar (Android), senão baixar. Devolve a mensagem para a tela ('' se o usuário cancelou). */
export async function entregarArquivo(blob: Blob, nome: string, titulo: string): Promise<string> {
  const arquivo = new File([blob], nome, { type: blob.type });
  try {
    if (navigator.canShare?.({ files: [arquivo] })) {
      await navigator.share({ files: [arquivo], title: titulo });
      return 'Arquivo pronto para enviar ou salvar.';
    }
  } catch (e) {
    if ((e as Error).name === 'AbortError') return '';
  }
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: nome });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return `Arquivo ${nome} baixado.`;
}
