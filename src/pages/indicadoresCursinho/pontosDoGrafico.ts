import type { Aplicacao } from "@/services/indicadores";

const diaCurto = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/**
 * Pontos da curva: só simulados com média. A chave do eixo é a posição — dois
 * simulados no mesmo dia tinham o mesmo rótulo e o balão do último mostrava o
 * do penúltimo (tickets/070). A lista tem uma linha por aplicação, então o
 * `simuladoId` pode repetir; a data fica só como rótulo.
 */
export function pontosDoGrafico(aplicacoes: Aplicacao[]) {
  return aplicacoes
    .filter((a) => a.media !== null)
    .map((a, posicao) => ({
      ...a,
      posicao,
      rotulo: a.em ? diaCurto(a.em) : a.nome,
    }));
}
