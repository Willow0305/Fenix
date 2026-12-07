/**
 * Endereço anterior dentro do site nesta aba (DT-122). Serve só para o link "Voltar" decidir
 * se pode usar o histórico do navegador, que devolve a lista com os filtros e a rolagem de
 * antes (docs/29). Fica na memória da aba: não sobrevive a recarregar, e aí o link navega
 * normalmente.
 */
let current: string | null = null;
let previous: string | null = null;

/** Registra a página que acabou de abrir (caminho com a consulta). */
export function recordNavigation(url: string): void {
  if (url === current) {
    return;
  }

  previous = current;
  current = url;
}

/** Caminho (sem a consulta) da página aberta antes da atual, se houver. */
export function previousPathname(): string | null {
  return previous === null ? null : (previous.split(/[?#]/)[0] ?? null);
}

/** Só para testes. */
export function resetNavigationHistory(): void {
  current = null;
  previous = null;
}
