import { Auth } from "../../store/auth"

/** O corpo do cadastro: a conta guarda só o apelido (tickets/073). */
export type UserRegister = {
    email: string;
    password: string;
    password_confirmation: string;
    nickname: string;
    /** "Tenho 14 anos ou mais" — a api confere e não grava. */
    isAtLeast14: boolean;
    lgpd: boolean;
    /** Só no cadastro pelo convite: vão para o colaborador, não para a conta. */
    firstName?: string;
    lastName?: string;
    socialName?: string;
    phone?: string;
}

export type User = Auth & {
    id: string;
    createdAt: Date;
    updatedAt: Date;
    lastAccess: Date;
    deletedAt: Date;
}
