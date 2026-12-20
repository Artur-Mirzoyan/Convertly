/** Builds a PDF from JPEG images, one image per page. No DOM access. */

const A4 = [595.28, 841.89];
const LETTER = [612, 792];
const MARGIN = 28;
const MAX_POINTS = 14400; // PDF viewers cap pages at 200 inches

const num = (n) => String(Math.round(n * 100) / 100);

/** Decide the page size and where the image sits on it. Sizes are in PDF points. */
export function layoutPage(width, height, mode) {
  if (mode === 'a4' || mode === 'letter') {
    const [w, h] = mode === 'a4' ? A4 : LETTER;
    const landscape = width > height;
    const pw = landscape ? h : w;
    const ph = landscape ? w : h;
    const scale = Math.min((pw - 2 * MARGIN) / width, (ph - 2 * MARGIN) / height);
    const iw = width * scale;
    const ih = height * scale;
    return { pw, ph, x: (pw - iw) / 2, y: (ph - ih) / 2, iw, ih };
  }
  const scale = Math.min(0.75, MAX_POINTS / Math.max(width, height)); // 96 px per inch to 72 pt per inch
  const iw = width * scale;
  const ih = height * scale;
  return { pw: iw, ph: ih, x: 0, y: 0, iw, ih };
}

/**
 * @param {{jpeg: Uint8Array, width: number, height: number}[]} images
 * @param {'fit'|'a4'|'letter'} mode
 */
export function buildPdf(images, mode = 'fit') {
  if (!images.length) throw new Error('There are no images to put in the PDF.');
  const enc = new TextEncoder();
  const chunks = [];
  const offsets = [];
  let length = 0;
  const push = (x) => {
    const b = typeof x === 'string' ? enc.encode(x) : x;
    chunks.push(b);
    length += b.length;
  };
  const object = (id, write) => {
    offsets[id] = length;
    push(`${id} 0 obj\n`);
    write();
    push('endobj\n');
  };

  const total = 2 + images.length * 3; // catalog, page tree, then page + image + content per image
  push('%PDF-1.4\n');
  push(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a])); // binary marker comment
  object(1, () => push('<</Type/Catalog/Pages 2 0 R>>\n'));
  const kids = images.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
  object(2, () => push(`<</Type/Pages/Kids[${kids}]/Count ${images.length}>>\n`));

  images.forEach((img, i) => {
    const pageId = 3 + i * 3;
    const imageId = pageId + 1;
    const contentId = pageId + 2;
    const L = layoutPage(img.width, img.height, mode);
    object(pageId, () =>
      push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${num(L.pw)} ${num(L.ph)}]/Resources<</XObject<</Im0 ${imageId} 0 R>>>>/Contents ${contentId} 0 R>>\n`)
    );
    object(imageId, () => {
      push(`<</Type/XObject/Subtype/Image/Width ${img.width}/Height ${img.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${img.jpeg.length}>>\nstream\n`);
      push(img.jpeg);
      push('\nendstream\n');
    });
    const content = `q ${num(L.iw)} 0 0 ${num(L.ih)} ${num(L.x)} ${num(L.y)} cm /Im0 Do Q`;
    object(contentId, () => push(`<</Length ${content.length}>>\nstream\n${content}\nendstream\n`));
  });

  const xref = length;
  let table = `xref\n0 ${total + 1}\n0000000000 65535 f \n`;
  for (let id = 1; id <= total; id++) table += String(offsets[id]).padStart(10, '0') + ' 00000 n \n';
  push(table + `trailer\n<</Size ${total + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(chunks, { type: 'application/pdf' });
}
