import type { PerfilResumo } from "@/lib/perfis";
import { User } from "../user/userRegister";

export interface UserRole {
    user: User & { nickname?: string };
    /** Todos os perfis, o principal primeiro; vazio = sem perfil (tickets/066). */
    roles: PerfilResumo[];
    /** Só com o filtro de cursinho (card 06 de `tela-de-usuarios`). */
    colaborador?: { ativo: boolean };
}