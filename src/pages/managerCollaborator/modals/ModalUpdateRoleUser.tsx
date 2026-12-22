import { ModalAtribuirPerfis } from "@/components/perfis/ModalAtribuirPerfis";
import type { PerfilResumo } from "@/lib/perfis";

interface ModalUpdateRoleUserProps {
  /** As funções deste cursinho que quem pede pode dar. */
  roles: PerfilResumo[];
  /** Todos os perfis da pessoa; os de fora do cursinho aparecem só para leitura. */
  perfisDaPessoa: PerfilResumo[];
  updateUserRole: (roleIds: string[]) => Promise<void>;
  handleClose: () => void;
  isOpen: boolean;
}

/**
 * Funções de um colaborador no cursinho (tickets/066 08a). O que a pessoa tem
 * fora dele (ex.: perfil do projeto) aparece só para leitura (D6).
 */
function ModalUpdateRoleUser({
  roles,
  perfisDaPessoa,
  updateUserRole,
  isOpen,
  handleClose,
}: ModalUpdateRoleUserProps) {
  return (
    <ModalAtribuirPerfis
      isOpen={isOpen}
      handleClose={handleClose}
      opcoes={roles}
      perfisDaPessoa={perfisDaPessoa}
      // ⚠️ Neutro: as opções vêm de `role/atribuiveis`, que tira as funções de
      // admin para quem não é admin — uma delas, deste cursinho, cai aqui.
      rotuloDoOutroLado="Outros perfis (não mudam aqui)"
      onSalvar={updateUserRole}
    />
  );
}

export default ModalUpdateRoleUser;
