import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { changeActive, api, toast } = vi.hoisted(() => ({
  changeActive: vi.fn(),
  api: vi.fn(),
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
    loading: vi.fn(),
    update: vi.fn(),
    dismiss: vi.fn(),
  },
}));
// O serviço de verdade roda: é ele que lê o `code` da recusa.
vi.mock("@/utils/fetchWrapper", () => ({ default: api }));
vi.mock("@/lib/toast", () => ({ toast }));
vi.mock("@/services/prepCourse/collaborator/change-active", () => ({
  changeActive,
}));
vi.mock("@/store/auth", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useAuthStore: () => ({ data: { token: "tok" } }),
}));

import type {
  PartnerPrepCourse,
  RepresentativeInvite,
} from "@/types/partnerPrepCourse/partnerPrepCourse";
import { ModalShowPrepCourse } from ".";

const cursinho = (
  representative: PartnerPrepCourse["representative"],
): PartnerPrepCourse => ({
  id: "c1",
  geo: {
    id: "g",
    name: "Cursinho Novo",
    category: "",
    street: "",
    number: "",
    complement: "",
    neighborhood: "",
    city: "Campinas",
    state: "SP",
    phone: "",
  },
  representative,
  logo: "",
  agreement: "",
  thumbnail: "",
  numberStudents: 0,
  numberMembers: 6,
  createdAt: "2026-01-10T12:00:00.000Z",
  updatedAt: "2026-01-10T12:00:00.000Z",
});

const ana = {
  id: "u1",
  name: "Ana Lima",
  email: "ana@x.com",
  phone: "11999998888",
};

describe("Detalhe do cursinho", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.mockReset();
    changeActive.mockReset().mockResolvedValue({ actived: false, roles: [] });
  });

  it("com representante mostra nome, e-mail e telefone", () => {
    render(<ModalShowPrepCourse isOpen prepCourse={cursinho(ana)} />);
    expect(screen.getByLabelText("Coordenador")).toHaveValue("Ana Lima");
    expect(screen.getByLabelText("Email do Coordenador")).toHaveValue(
      "ana@x.com",
    );
    expect(screen.getByLabelText("Telefone do Coordenador")).toHaveValue(
      "11999998888",
    );
  });

  it("⚠️ sem representante abre com os campos vazios (075/01)", () => {
    render(<ModalShowPrepCourse isOpen prepCourse={cursinho(null)} />);
    expect(screen.getByLabelText("Nome do Cursinho")).toHaveValue(
      "Cursinho Novo",
    );
    const coordenador = screen.getByLabelText("Coordenador");
    expect(coordenador).toHaveValue("");
    expect(coordenador).toHaveAttribute("placeholder", "Sem coordenador");
    expect(screen.getByLabelText("Email do Coordenador")).toHaveValue("");
    expect(screen.getByLabelText("Telefone do Coordenador")).toHaveValue("");
  });

  /** tickets/075 03 */
  describe("convite de representante", () => {
    const onChanged = vi.fn();
    const perfis = [
      { id: "gestor", name: "Gestor", base: true, gerenciarPermissoesCursinho: true },
      { id: "prof", name: "Professor", base: true, gerenciarPermissoesCursinho: false },
    ];
    const convite = (over = {}): RepresentativeInvite => ({
      id: "i1",
      email: "bia@x.com",
      status: "pendente",
      expiresAt: "2027-01-08T15:00:00.000Z",
      roles: [{ id: "gestor", name: "Gestor" }],
      ...over,
    });
    const json = (status: number, corpo?: unknown) => ({
      status,
      json: async () => corpo,
    });
    /** Responde a lista de perfis e, às outras chamadas, na ordem dada. */
    const responder = (...respostas: ReturnType<typeof json>[]) =>
      api.mockImplementation(async (url: string) =>
        url.endsWith("/representative-roles") ? json(200, perfis) : respostas.shift(),
      );
    const chamadas = () =>
      api.mock.calls
        .filter(([url]) => !url.endsWith("/representative-roles"))
        .map(([url, init]) => ({
          rota: `${init.method} ${url.replace(/^.*partner-prep-course/, "")}`,
          corpo: init.body && JSON.parse(init.body),
        }));

    const abrir = (c: PartnerPrepCourse) =>
      render(<ModalShowPrepCourse isOpen prepCourse={c} onChanged={onChanged} />);
    const clicar = (nome: string) =>
      fireEvent.click(screen.getByRole("button", { name: nome }));
    const marcar = (lista: "novo" | "antigo", nome: string) =>
      fireEvent.click(
        within(
          document.querySelector<HTMLElement>(`[data-seletor-funcoes="${lista}"]`)!,
        ).getByRole("checkbox", { name: nome }),
      );
    const preencher = async (email: string, comAntigo: boolean) => {
      clicar("Editar informações");
      clicar(comAntigo ? "Trocar representante" : "Convidar representante");
      await waitFor(() =>
        expect(document.querySelector('[data-seletor-funcoes="novo"]')).toBeTruthy(),
      );
      fireEvent.change(screen.getByLabelText(/E-mail de quem vai representar/), {
        target: { value: email },
      });
      marcar("novo", "Gestor");
      if (comAntigo) marcar("antigo", "Professor");
    };

    it("sem representante: convida e mostra o convite pendente", async () => {
      responder(json(201, convite({ emailSent: true })));
      abrir(cursinho(null));
      await preencher(" bia@x.com ", false);
      clicar("Enviar convite");

      expect(await screen.findByText("Pendente")).toBeInTheDocument();
      expect(screen.getByText("bia@x.com")).toBeInTheDocument();
      expect(screen.getByText("Vale até 08/01")).toBeInTheDocument();
      expect(chamadas()).toEqual([
        {
          rota: "POST /c1/representative-invite",
          corpo: { email: "bia@x.com", roleIds: ["gestor"] },
        },
      ]);
      expect(onChanged).toHaveBeenCalledWith(
        expect.objectContaining({
          representativeInvite: expect.objectContaining({ email: "bia@x.com" }),
        }),
      );
    });

    it("⚠️ com representante: só envia com o perfil novo do atual escolhido", async () => {
      responder(json(201, convite()));
      abrir(cursinho(ana));
      await preencher("bia@x.com", true);
      marcar("antigo", "Professor"); // desmarca
      expect(screen.getByRole("button", { name: "Enviar convite" })).toBeDisabled();
      marcar("antigo", "Professor");
      clicar("Enviar convite");
      await screen.findByText("Pendente");
      expect(chamadas()[0].corpo).toEqual({
        email: "bia@x.com",
        roleIds: ["gestor"],
        previousRepresentativeRoleIds: ["prof"],
      });
      // Ana continua no cargo até o aceite
      expect(screen.getByLabelText("Coordenador")).toHaveValue("Ana Lima");
    });

    it("o e-mail não saiu: avisa, com o convite na tela", async () => {
      responder(json(201, convite({ emailSent: false })));
      abrir(cursinho(null));
      await preencher("bia@x.com", false);
      clicar("Enviar convite");
      await screen.findByText("Pendente");
      expect(toast.warning).toHaveBeenCalledWith(
        expect.stringContaining("não saiu"),
        expect.anything(),
      );
      expect(toast.success).not.toHaveBeenCalled();
    });

    it("avisa quando nenhum perfil escolhido gerencia permissões", async () => {
      responder();
      abrir(cursinho(null));
      await preencher("bia@x.com", false);
      expect(screen.queryByText("Sem gestão de permissões")).toBeNull();
      marcar("novo", "Gestor");
      marcar("novo", "Professor");
      expect(screen.getByText("Sem gestão de permissões")).toBeInTheDocument();
    });

    describe("a pessoa já é colaboradora deste cursinho", () => {
      const recusa = (over = {}) =>
        json(409, {
          message: "Já é colaboradora",
          code: "COLLABORATOR_OF_THIS_PREP_COURSE",
          userId: "u2",
          name: "Bia Souza",
          active: true,
          roles: [{ id: "prof", name: "Professor" }],
          ...over,
        });
      const bia = {
        id: "u2",
        name: "Bia Souza",
        email: "bia@x.com",
        phone: "11977776666",
        collaboratorId: "col-2",
      };

      it("⚠️ mostra o que muda para as duas; cancelar não muda nada", async () => {
        responder(recusa());
        abrir(cursinho(ana));
        await preencher("bia@x.com", true);
        clicar("Enviar convite");
        const popup = within(await screen.findByRole("alertdialog"));
        expect(popup.getByText(/passa a representar/)).toHaveTextContent(
          "Bia Souza passa a representar o cursinho com Gestor (hoje: Professor).",
        );
        expect(popup.getByText(/deixa o cargo/)).toHaveTextContent(
          "Ana Lima deixa o cargo e continua no cursinho com Professor.",
        );
        fireEvent.click(popup.getByRole("button", { name: "Cancelar" }));
        await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
        expect(chamadas()).toHaveLength(1);
        expect(onChanged).not.toHaveBeenCalled();
        // o digitado continua
        expect(
          screen.getByLabelText(/E-mail de quem vai representar/),
        ).toHaveValue("bia@x.com");
      });

      it("confirmar troca na hora, sem convite pendente", async () => {
        responder(recusa({ active: false }), json(200, bia));
        abrir({ ...cursinho(ana), representativeInvite: convite() });
        await preencher("bia@x.com", true);
        clicar("Enviar convite");
        fireEvent.click(
          await screen.findByRole("button", { name: "Tornar representante" }),
        );
        await waitFor(() =>
          expect(screen.getByLabelText("Coordenador")).toHaveValue("Bia Souza"),
        );
        expect(chamadas()[1]).toEqual({
          rota: "PUT /representative/c1",
          corpo: {
            representative: "u2",
            roleIds: ["gestor"],
            previousRepresentativeRoleIds: ["prof"],
          },
        });
        expect(screen.queryByText("Pendente")).toBeNull();
        // estava inativa: conta mais uma pessoa ativa
        expect(onChanged).toHaveBeenCalledWith(
          expect.objectContaining({
            representative: bia,
            representativeInvite: null,
            numberMembers: 7,
          }),
        );
      });
    });

    it("troca na hora recusada: mostra o motivo, e nada muda na tela", async () => {
      responder(
        json(409, {
          message: "Já é colaboradora",
          code: "COLLABORATOR_OF_THIS_PREP_COURSE",
          userId: "u2",
          name: "Bia Souza",
          active: true,
          roles: [],
        }),
        json(409, { message: "O cursinho mudou" }),
      );
      abrir(cursinho(ana));
      await preencher("bia@x.com", true);
      clicar("Enviar convite");
      fireEvent.click(
        await screen.findByRole("button", { name: "Tornar representante" }),
      );
      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith("O cursinho mudou"),
      );
      expect(onChanged).not.toHaveBeenCalled();
      expect(screen.getByLabelText(/E-mail de quem vai representar/)).toHaveValue(
        "bia@x.com",
      );
    });

    it("reenviar para quem já é daqui: diz como trocar, e o convite continua", async () => {
      responder(
        json(409, { message: "não", code: "COLLABORATOR_OF_THIS_PREP_COURSE" }),
      );
      abrir({ ...cursinho(null), representativeInvite: convite() });
      clicar("Reenviar");
      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith(
          expect.stringContaining("já faz parte deste cursinho"),
        ),
      );
      expect(screen.getByText("Pendente")).toBeInTheDocument();
      expect(onChanged).not.toHaveBeenCalled();
    });

    it("reenviar para quem está em outro cursinho: popup com o nome", async () => {
      responder(
        json(409, {
          message: "não",
          code: "ACTIVE_IN_ANOTHER_PREP_COURSE",
          prepCourseName: "Semear",
        }),
      );
      abrir({ ...cursinho(null), representativeInvite: convite() });
      clicar("Reenviar");
      expect(await screen.findByRole("alertdialog")).toHaveTextContent(
        /outro cursinho: Semear/,
      );
      expect(onChanged).not.toHaveBeenCalled();
    });

    it("⚠️ duas ações juntas: a segunda resposta não desfaz a primeira", async () => {
      let reenvioResponde!: (r: unknown) => void;
      api.mockReturnValue(new Promise((r) => (reenvioResponde = r)));
      abrir({
        ...cursinho({ ...ana, collaboratorId: "col-1" }),
        representativeInvite: convite(),
      });
      clicar("Reenviar");
      clicar("Editar informações");
      clicar("Inativar representante");
      clicar("Inativar");
      await waitFor(() =>
        expect(screen.getByLabelText("Coordenador")).toHaveValue(""),
      );
      reenvioResponde(json(201, convite({ email: "nova@x.com" })));
      await screen.findByText("nova@x.com");
      expect(screen.getByLabelText("Coordenador")).toHaveValue("");
      expect(onChanged).toHaveBeenLastCalledWith(
        expect.objectContaining({ representative: null, numberMembers: 5 }),
      );
    });

    it.each([
      ["ACTIVE_IN_ANOTHER_PREP_COURSE", /ativo em outro cursinho: Semear/],
      ["REPRESENTS_ANOTHER_PREP_COURSE", /já representa outro cursinho: Semear/],
    ])("⚠️ %s: popup só informa, sem forçar", async (code, texto) => {
      responder(json(409, { message: "não", code, prepCourseName: "Semear" }));
      abrir(cursinho(null));
      await preencher("bia@x.com", false);
      clicar("Enviar convite");
      const popup = within(await screen.findByRole("alertdialog"));
      expect(screen.getByRole("alertdialog")).toHaveTextContent(texto);
      expect(popup.getAllByRole("button")).toHaveLength(1);
      fireEvent.click(popup.getByRole("button", { name: "Entendi" }));
      await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
      expect(chamadas()).toHaveLength(1);
      expect(onChanged).not.toHaveBeenCalled();
    });

    it("vencido: reenviar traz o convite de volta como pendente", async () => {
      responder(json(201, convite({ emailSent: true })));
      abrir({
        ...cursinho(null),
        representativeInvite: convite({ status: "expirado" }),
      });
      expect(screen.getByText("Vencido")).toBeInTheDocument();
      expect(screen.getByText("Venceu em 08/01")).toBeInTheDocument();
      clicar("Reenviar");
      expect(await screen.findByText("Pendente")).toBeInTheDocument();
      expect(chamadas()[0].rota).toBe("POST /c1/representative-invite/resend");
      expect(onChanged).toHaveBeenCalled();
    });

    it("cancelar o convite pede confirmação e tira da tela", async () => {
      responder(json(204));
      abrir({ ...cursinho(null), representativeInvite: convite() });
      clicar("Cancelar convite");
      expect(chamadas()).toHaveLength(0);
      fireEvent.click(
        within(screen.getByRole("alertdialog")).getByRole("button", {
          name: "Cancelar convite",
        }),
      );
      await waitFor(() => expect(screen.queryByText("Pendente")).toBeNull());
      expect(chamadas()[0].rota).toBe("DELETE /c1/representative-invite");
      expect(onChanged).toHaveBeenCalledWith(
        expect.objectContaining({ representativeInvite: null }),
      );
    });

    it("recusado no cancelamento: o convite continua e o motivo aparece", async () => {
      responder(json(404, { message: "Convite não encontrado" }));
      abrir({ ...cursinho(null), representativeInvite: convite() });
      clicar("Cancelar convite");
      fireEvent.click(
        within(screen.getByRole("alertdialog")).getByRole("button", {
          name: "Cancelar convite",
        }),
      );
      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith("Convite não encontrado"),
      );
      expect(screen.getByText("Pendente")).toBeInTheDocument();
    });
  });

  /** tickets/077 04 */
  describe("inativar o representante", () => {
    const onChanged = vi.fn();
    const abrirEditando = (collaboratorId: string | null) => {
      const c = cursinho({ ...ana, collaboratorId });
      render(
        <ModalShowPrepCourse isOpen prepCourse={c} onChanged={onChanged} />,
      );
      expect(
        screen.queryByRole("button", { name: "Inativar representante" }),
      ).toBeNull();
      fireEvent.click(
        screen.getByRole("button", { name: "Editar informações" }),
      );
    };

    it("avisa que o cursinho fica sem representante, inativa e limpa os campos", async () => {
      abrirEditando("col-1");
      fireEvent.click(
        screen.getByRole("button", { name: "Inativar representante" }),
      );
      expect(screen.getByText(/ficará sem representante/)).toBeInTheDocument();
      expect(changeActive).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole("button", { name: "Inativar" }));
      await waitFor(() =>
        expect(changeActive).toHaveBeenCalledWith("tok", "col-1", false),
      );
      await waitFor(() =>
        expect(onChanged).toHaveBeenCalledWith(
          expect.objectContaining({ representative: null, numberMembers: 5 }),
        ),
      );
      expect(screen.getByLabelText("Coordenador")).toHaveValue("");
    });

    it("recusado pela api: o representante continua", async () => {
      changeActive.mockRejectedValue(new Error("não pode"));
      abrirEditando("col-1");
      fireEvent.click(
        screen.getByRole("button", { name: "Inativar representante" }),
      );
      fireEvent.click(screen.getByRole("button", { name: "Inativar" }));
      await waitFor(() => expect(changeActive).toHaveBeenCalled());
      expect(screen.getByLabelText("Coordenador")).toHaveValue("Ana Lima");
    });

    it("sem vínculo ativo: não há o que inativar", () => {
      abrirEditando(null);
      expect(
        screen.queryByRole("button", { name: "Inativar representante" }),
      ).toBeNull();
    });
  });
});
