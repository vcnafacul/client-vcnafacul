import { UsuarioDaSessao } from "@/store/auth";

type Nomes = Pick<
  UsuarioDaSessao,
  "nickname" | "firstName" | "lastName" | "socialName" | "useSocialName"
>;

/** Como chamar quem está logado: apelido; sem ele, nome social (se usa) ou primeiro nome. */
export function nomeDaSessao(user: Nomes): string {
  const primeiro =
    user.useSocialName && user.socialName ? user.socialName : user.firstName;
  return user.nickname || primeiro || "";
}

/** Nome e sobrenome; sem eles, o apelido. */
export function nomeCompletoDaSessao(user: Nomes): string {
  const { nickname, ...nomes } = user;
  return (
    [nomeDaSessao(nomes), user.lastName].filter(Boolean).join(" ") ||
    nickname ||
    ""
  );
}
