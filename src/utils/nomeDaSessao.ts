import { UsuarioDaSessao } from "@/store/auth";

type Nomes = Pick<
  UsuarioDaSessao,
  "nickname" | "firstName" | "socialName" | "useSocialName"
>;

/** Como chamar quem está logado: apelido; sem ele, nome social (se usa) ou primeiro nome. */
export function nomeDaSessao(user: Nomes): string {
  const primeiro =
    user.useSocialName && user.socialName ? user.socialName : user.firstName;
  return user.nickname || primeiro || "";
}
