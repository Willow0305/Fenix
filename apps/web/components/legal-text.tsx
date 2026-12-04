import { Fragment } from 'react';

import { parseLegalText } from '../lib/legal-text';

/**
 * Texto jurídico com títulos, listas e parágrafos (DT-113). `level` é o nível do título
 * principal: 2 numa página que já tem h1.
 */
export function LegalText({
  content,
  level = 2,
  className
}: {
  readonly content: string;
  readonly level?: 2 | 3;
  readonly className?: string;
}) {
  return (
    <div className={['legal-text', className].filter(Boolean).join(' ')}>
      {parseLegalText(content).map((block, index) => {
        if (block.kind === 'heading') {
          const tag = block.level === 1 ? level : level + 1;

          return tag === 2 ? (
            <h2 key={index}>{block.text}</h2>
          ) : tag === 3 ? (
            <h3 key={index}>{block.text}</h3>
          ) : (
            <h4 key={index}>{block.text}</h4>
          );
        }

        if (block.kind === 'list') {
          return (
            <ul key={index}>
              {block.items.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          );
        }

        return (
          <p key={index}>
            {block.lines.map((line, i) => (
              <Fragment key={i}>
                {i > 0 ? <br /> : null}
                {line}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
