import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export enum Gender {
  Male,
  Female,
  Other,
}

const initialUser: AuthProps = {
  user: {
    firstName: "",
    lastName: "",
    email: "",
    gender: Gender.Other,
    birthday: "",
    phone: "",
    state: "",
    city: "",
    lgpd: false,
    about: "",
    useSocialName: false,
  },
  token: "",
  permissao: {},
  profiles: [],
};

/** O que o Meu perfil edita na conta. */
export type AuthUpdate = { nickname: string };

export type Auth = {
  firstName: string;
  lastName: string;
  socialName?: string;
  gender: Gender;
  birthday: string;
  phone: string;
  state: string;
  city: string;
  about?: string;
  useSocialName: boolean;
  email: string;
  lgpd: boolean;
};

/**
 * O usuário logado, lido do token. Só o e-mail é certo: conta nova pode não ter
 * dados pessoais, e eles vão sair do token (tickets/073).
 */
export type UsuarioDaSessao = Partial<Omit<Auth, "email">> & {
  email: string;
  nickname?: string;
};

export type AuthProps = {
  user: UsuarioDaSessao;
  token: string;
  permissao: Record<string, boolean>;
  profiles: string[];
};

type AuthState = {
  data: AuthProps;
  doAuth: (auth: AuthProps) => void;
  logout: () => void;
  updateAccount: (auth: UsuarioDaSessao) => void;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      data: initialUser,
      doAuth: (auth: AuthProps) => set({ data: auth }),
      logout: () => {
        set({
          data: {
            user: { ...initialUser.user },
            token: "",
            permissao: {},
            profiles: [],
          },
        });
      },
      // junta: a resposta da api pode não trazer o apelido, que veio no token
      updateAccount: (auth: UsuarioDaSessao) =>
        set((s) => ({
          data: { ...s.data, user: { ...s.data.user, ...auth } },
        })),
    }),
    {
      name: "auth-storage", // name of the item in the storage (must be unique)
      storage: createJSONStorage(() => localStorage), // (optional) by default, 'localStorage' is used
    }
  )
);
