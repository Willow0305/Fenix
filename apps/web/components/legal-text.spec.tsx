import { render, screen } from '@testing-library/react';

import { parseLegalText } from '../lib/legal-text';
import { LegalText } from './legal-text';

describe('texto jurídico formatado (DT-121)', () => {
  it('reconhece títulos numerados, subtítulos, listas e parágrafos', () => {
    const blocks = parseLegalText(
      [
        '1. Quem somos',
        'Este site é do clube.',
        '',
        '9.1. Produtos e vendedor',
        'A loja vende produtos:',
        '- do clube;',
        '- de parceiros.',
        'Depois da lista, outro parágrafo.'
      ].join('\n')
    );

    expect(blocks).toEqual([
      { kind: 'heading', level: 1, text: '1. Quem somos' },
      { kind: 'paragraph', lines: ['Este site é do clube.'] },
      { kind: 'heading', level: 2, text: '9.1. Produtos e vendedor' },
      { kind: 'paragraph', lines: ['A loja vende produtos:'] },
      { kind: 'list', items: ['do clube;', 'de parceiros.'] },
      { kind: 'paragraph', lines: ['Depois da lista, outro parágrafo.'] }
    ]);
  });

  it('não transforma em título um item numerado que é frase', () => {
    expect(parseLegalText('1. Respeito: sem ofensas, xingamentos ou ameaças.')).toEqual([
      { kind: 'paragraph', lines: ['1. Respeito: sem ofensas, xingamentos ou ameaças.'] }
    ]);
  });

  it('mantém as quebras de linha de texto sem marcas', () => {
    expect(parseLegalText('Primeira linha\nsegunda linha\n\nOutro parágrafo')).toEqual([
      { kind: 'paragraph', lines: ['Primeira linha', 'segunda linha'] },
      { kind: 'paragraph', lines: ['Outro parágrafo'] }
    ]);
  });

  it('aceita títulos com # colados de Markdown', () => {
    expect(parseLegalText('## Seus direitos\n### Como pedir')).toEqual([
      { kind: 'heading', level: 1, text: 'Seus direitos' },
      { kind: 'heading', level: 2, text: 'Como pedir' }
    ]);
  });

  it('usa o nível de título pedido', () => {
    render(<LegalText content={'1. Quem somos\n1.1. Contato\nTexto.'} level={3} />);

    expect(screen.getByRole('heading', { level: 3, name: '1. Quem somos' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 4, name: '1.1. Contato' })).toBeTruthy();
  });
});
