import type {
  ConvitePorToken,
  SituacaoDoConvite,
} from "@/services/prepCourse/conviteColaborador";

/**
 * Textos do convite, na página do link e nos dois cadastros (email e Google).
 *
 * ⚠️ **Módulo próprio** pelo `react-refresh/only-export-components`.
 */

type Tipo = Pick<ConvitePorToken, "type">;

/** O convite de representante sai da administração, não do cursinho (075/03). */
export const convidaRepresentante = (c: Tipo) => c.type === "representative";

/** O que dizer a quem abre um link que não vale mais. */
export function mensagemDaSituacao(
  c: Tipo & { situacao: Exclude<SituacaoDoConvite, "pendente"> },
): string {
  const equipe = convidaRepresentante(c);
  switch (c.situacao) {
    case "expirado":
      return equipe
        ? "Este convite expirou. Peça à equipe do Você na Facul que envie um novo."
        : "Este convite expirou. Peça à coordenação do cursinho que envie um novo.";
    case "aceito":
      return "Este convite já foi aceito.";
    case "cancelado":
      return equipe
        ? "Este convite foi cancelado pela equipe do Você na Facul."
        : "Este convite foi cancelado pela coordenação do cursinho.";
  }
}

/** "à equipe do Você na Facul" ou "ao cursinho": a quem pedir outro convite. */
export const aQuemPedirOutro = (c: Tipo) =>
  convidaRepresentante(c) ? "à equipe do Você na Facul" : "ao cursinho";

/** O aviso de sucesso depois de aceitar. */
export const fraseDeEntrada = (
  c: Tipo & Pick<ConvitePorToken, "nomeCursinho" | "funcao">,
) =>
  convidaRepresentante(c)
    ? `Você agora representa o ${c.nomeCursinho}.`
    : `Você agora faz parte do ${c.nomeCursinho} como ${c.funcao}.`;
