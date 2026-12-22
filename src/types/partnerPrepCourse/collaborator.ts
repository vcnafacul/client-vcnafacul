export interface Collaborator {
  id: string;
  photo: string;
  description: string;
  actived: boolean;
  createdAt: Date;
  updatedAt: Date;
  user: {
    id: string;
    name: string;
    email: string;
    phone: string;
    /** Todos os perfis, o principal primeiro; vazio = sem perfil (066). */
    roles: { id: string; name: string }[];
    lastAccess: Date;
  };
}
