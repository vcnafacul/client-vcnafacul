import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const getRoleNew = vi.hoisted(() => vi.fn());
vi.mock("../../../services/roles/getRole", () => ({ getRoleNew }));
vi.mock("../../../store/auth", () => ({
  useAuthStore: () => ({ data: { token: "tk" } }),
}));

import ModalUpdateRoleUser from "./ModalUpdateRoleUser";
import ModalRole from "../../dashRoles/modals/ModalRole";

const roles = [{ id: "r1", name: "Professor" }];

describe.each([
  ["colaboradores (ModalUpdateRoleUser)", ModalUpdateRoleUser],
  ["usuários (ModalRole)", ModalRole],
])("troca de função de quem não tem perfil — %s (066/06)", (_, Modal) => {
  it("mostra 'Sem perfil', não fica em 'Carregando...' e não busca perfil vazio", () => {
    render(
      <Modal
        isOpen
        roles={roles}
        role={{ id: "", name: "" }}
        updateUserRole={vi.fn()}
        handleClose={vi.fn()}
      />,
    );

    expect(screen.getByText("Sem perfil")).toBeInTheDocument();
    expect(screen.getByText(/só as permissões de aluno/)).toBeInTheDocument();
    expect(screen.queryByText("Carregando...")).toBeNull();
    expect(getRoleNew).not.toHaveBeenCalled();
  });
});
