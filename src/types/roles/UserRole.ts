import type { PerfilResumo } from "@/lib/perfis";
import { User } from "../user/userRegister";

export interface UserRole {
    user: User;
    /** O perfil principal; `null`/`''` sem perfil. Saem no card 09 da 066. */
    roleId: string | null;
    roleName: string;
    /** Todos os perfis, o principal primeiro; vazio = sem perfil (tickets/066). */
    roles?: PerfilResumo[];
    /** Só com o filtro de cursinho (card 06 de `tela-de-usuarios`). */
    colaborador?: { ativo: boolean };
}