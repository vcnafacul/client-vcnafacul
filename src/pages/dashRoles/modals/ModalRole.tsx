import { ModalAtribuirPerfis } from "@/components/perfis/ModalAtribuirPerfis";
import type { PerfilResumo } from "@/lib/perfis";

interface ModalRoleProps {
  /** Perfis de plataforma (`GET /role` só traz esses — D6). */
  roles: PerfilResumo[];
  /** Todos os perfis da pessoa; os de cursinho aparecem só para leitura. */
  perfisDaPessoa: PerfilResumo[];
  updateUserRole: (roleIds: string[]) => Promise<void>;
  handleClose: () => void;
  isOpen: boolean;
}

/**
 * Perfis de plataforma de um usuário, na tela do admin (tickets/066 08a). A
 * função que a pessoa tem num cursinho é dada pela tela do cursinho.
 */
function ModalRole({
  roles,
  perfisDaPessoa,
  updateUserRole,
  isOpen,
  handleClose,
}: ModalRoleProps) {
  return (
    <ModalAtribuirPerfis
      isOpen={isOpen}
      handleClose={handleClose}
      opcoes={roles}
      perfisDaPessoa={perfisDaPessoa}
      rotuloDoOutroLado="Funções em cursinho"
      onSalvar={updateUserRole}
    />
  );
}

export default ModalRole;
