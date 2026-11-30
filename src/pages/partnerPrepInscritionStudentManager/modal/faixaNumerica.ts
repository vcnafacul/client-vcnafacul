/**
 * Faixas da regra "Faixa Numérica". Cada limite entra na faixa, a não ser que
 * includeMin/includeMax seja false (tickets/064, card 02) — a mesma regra do form.
 */
export interface FaixaNumerica {
  min: number | null;
  max: number | null;
  points: number;
  includeMin?: boolean;
  includeMax?: boolean;
}

const limite = (v: number) => (Number.isFinite(v) ? String(v) : "∞");

/**
 * O mesmo que o form recusa ao criar: faixas sobrepostas, ou encostadas com o
 * limite comum dentro das duas. Devolve a mensagem, ou null se estiver tudo certo.
 */
export function conflitoEntreFaixas(faixas: FaixaNumerica[]): string | null {
  const norm = faixas
    .map((r) => ({
      min: r.min ?? Number.NEGATIVE_INFINITY,
      max: r.max ?? Number.POSITIVE_INFINITY,
      includeMin: r.includeMin !== false,
      includeMax: r.includeMax !== false,
    }))
    .sort((a, b) => a.min - b.min || a.max - b.max);

  for (let i = 1; i < norm.length; i++) {
    const anterior = norm[i - 1];
    const atual = norm[i];
    const nomes = `${limite(anterior.min)}–${limite(anterior.max)} e ${limite(atual.min)}–${limite(atual.max)}`;
    if (atual.min < anterior.max) return `As faixas ${nomes} se sobrepõem.`;
    if (atual.min === anterior.max && anterior.includeMax && atual.includeMin) {
      return `As faixas ${nomes} incluem o mesmo valor (${atual.min}). Desmarque “entra na faixa” em uma delas.`;
    }
  }
  return null;
}

/** "0 a 1000 (sem o 1000)": a faixa como o cursinho lê. */
export function descreverFaixa(r: FaixaNumerica): string {
  const fora = [
    r.min !== null && r.includeMin === false ? `o ${r.min}` : null,
    r.max !== null && r.includeMax === false ? `o ${r.max}` : null,
  ].filter(Boolean);
  const base = `${r.min ?? "∞"} a ${r.max ?? "∞"}`;
  return fora.length ? `${base} (sem ${fora.join(" e ")})` : base;
}
