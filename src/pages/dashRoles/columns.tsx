import { dataOrdenavel, type DashColumn } from "@/components/dashV2";
import type { UserRole } from "../../types/roles/UserRole";
import { nomeDosPerfis } from "@/lib/perfis";

/**
 * A função na tela de usuários (tickets/066 06): todos os perfis; sem perfil
 * é "Aluno (sem perfil)".
 */
export const funcaoDoUsuario = (ur: Pick<UserRole, "roles">) =>
  nomeDosPerfis(ur.roles);
import { formatDate } from "../../utils/date";

/** Quando o campo não veio. */
export const VAZIO = "—";

/** A conta só tem apelido e e-mail (tickets/073). */
export const apelidoDoUsuario = (u: UserRole["user"]) => u.nickname || VAZIO;

/**
 * As colunas da tela de usuários (card 03 de `tela-de-usuarios`).
 *
 * ⚠️ **Fora do componente**, como em `dashProvas/columns`: identidade estável,
 * sem invalidar o `useMemo` das colunas do template a cada render.
 *
 * ⚠️ **Último acesso** entrou porque ajuda a achar a conta certa entre
 * homônimos — a conta que ninguém usa há um ano raramente é a procurada.
 */
export const colunasDeUsuario: DashColumn<UserRole>[] = [
  {
    id: "apelido",
    header: "Apelido",
    primary: true,
    cell: (ur) => apelidoDoUsuario(ur.user),
    sortValue: (ur) => apelidoDoUsuario(ur.user).toLocaleLowerCase("pt-BR"),
  },
  {
    id: "email",
    header: "Email",
    cell: (ur) => ur.user.email ?? VAZIO,
    sortValue: (ur) => ur.user.email ?? null,
  },
  {
    id: "funcao",
    header: "Função",
    cell: (ur) => funcaoDoUsuario(ur),
    sortValue: (ur) => funcaoDoUsuario(ur).toLocaleLowerCase("pt-BR"),
  },
  {
    id: "cadastro",
    header: "Cadastro",
    hideBelow: "md",
    cell: (ur) =>
      ur.user.createdAt ? formatDate(String(ur.user.createdAt)) : VAZIO,
    sortValue: (ur) => dataOrdenavel(ur.user.createdAt),
  },
  {
    id: "ultimoAcesso",
    header: "Último acesso",
    hideBelow: "md",
    cell: (ur) =>
      ur.user.lastAccess ? formatDate(String(ur.user.lastAccess)) : "Nunca",
    sortValue: (ur) => dataOrdenavel(ur.user.lastAccess),
  },
];

/**
 * **Ativo** — só com o filtro de cursinho (card 06): "colaboradores de X"
 * traz os inativos também, e a tabela precisa dizer quem é quem.
 */
export const colunaAtivo: DashColumn<UserRole> = {
  id: "ativo",
  header: "Ativo",
  cell: (ur) =>
    ur.colaborador ? (ur.colaborador.ativo ? "Sim" : "Não") : VAZIO,
  sortValue: (ur) =>
    ur.colaborador ? (ur.colaborador.ativo ? 1 : 0) : null,
};

/** A coluna Ativo entra depois da Função. */
export const colunasComAtivo: DashColumn<UserRole>[] = [
  ...colunasDeUsuario.slice(0, 3),
  colunaAtivo,
  ...colunasDeUsuario.slice(3),
];
