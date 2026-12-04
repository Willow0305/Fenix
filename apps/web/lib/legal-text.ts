/**
 * Estrutura dos textos jurídicos salvos em Configurações (termos, política, termo de imagem):
 * texto simples, em que "1. Título" sem ponto final vira título, "- item" vira lista e linha em
 * branco separa parágrafos (DT-113). Texto sem nenhuma dessas marcas continua igual: cada
 * parágrafo com suas quebras de linha.
 */
export type LegalBlock =
  | { readonly kind: 'heading'; readonly level: 1 | 2; readonly text: string }
  | { readonly kind: 'paragraph'; readonly lines: readonly string[] }
  | { readonly kind: 'list'; readonly items: readonly string[] };

/** Dica para quem edita estes textos no painel: as marcas que viram título e lista. */
export const LEGAL_TEXT_FORMAT_HINT =
  'Linha como "1. Título", sem ponto final, vira título; linha começando com "- " vira item de lista; linha em branco separa parágrafos.';

/** Título numerado é curto e não termina como frase: "3. Onde a imagem pode aparecer". */
const NUMBERED_HEADING = /^(\d+(?:\.\d+)*)\.?\s+(\S.*)$/;
const MARKDOWN_HEADING = /^(#{1,3})\s+(\S.*)$/;
const LIST_ITEM = /^[-•*]\s+(\S.*)$/;
const HEADING_MAX = 90;

function heading(line: string): LegalBlock | null {
  const markdown = MARKDOWN_HEADING.exec(line);

  if (markdown?.[1] !== undefined && markdown[2] !== undefined) {
    return { kind: 'heading', level: markdown[1].length >= 3 ? 2 : 1, text: markdown[2] };
  }

  const numbered = NUMBERED_HEADING.exec(line);

  if (numbered?.[1] === undefined || line.length > HEADING_MAX || /[.;:,!?]$/.test(line)) {
    return null;
  }

  return { kind: 'heading', level: numbered[1].includes('.') ? 2 : 1, text: line };
}

export function parseLegalText(content: string): LegalBlock[] {
  const blocks: LegalBlock[] = [];
  let paragraph: string[] = [];
  let list: string[] = [];

  const flush = () => {
    if (paragraph.length > 0) {
      blocks.push({ kind: 'paragraph', lines: paragraph });
      paragraph = [];
    }

    if (list.length > 0) {
      blocks.push({ kind: 'list', items: list });
      list = [];
    }
  };

  for (const raw of content.split(/\r?\n/)) {
    const line = raw.trim();

    if (line === '') {
      flush();
      continue;
    }

    const item = LIST_ITEM.exec(line);

    if (item?.[1] !== undefined) {
      if (paragraph.length > 0) {
        blocks.push({ kind: 'paragraph', lines: paragraph });
        paragraph = [];
      }

      list.push(item[1]);
      continue;
    }

    const title = heading(line);

    if (title) {
      flush();
      blocks.push(title);
      continue;
    }

    if (list.length > 0) {
      blocks.push({ kind: 'list', items: list });
      list = [];
    }

    paragraph.push(line);
  }

  flush();

  return blocks;
}
