import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { api, toast } = vi.hoisted(() => ({
  api: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));
vi.mock("@/utils/fetchWrapper", () => ({ default: api }));
vi.mock("@/services/geolocation/getGeoByName", () => ({
  getGeoByName: async () => [{ id: "g1", name: "Cursinho Semear" }],
}));
vi.mock("@/lib/toast", () => ({ toast }));
vi.mock("@/store/auth", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useAuthStore: () => ({ data: { token: "tok" } }),
}));

import { ModalCreatePrepCourse } from ".";

const json = (status: number, corpo?: unknown) => ({ status, json: async () => corpo });
const criado = {
  id: "novo",
  representative: null,
  representativeInvite: { id: "i", email: "bia@x.com", status: "pendente", emailSent: true },
};

/** tickets/075 03 */
describe("Criar cursinho", () => {
  const onSuccess = vi.fn();
  let resposta: ReturnType<typeof json>;

  beforeEach(() => {
    vi.clearAllMocks();
    resposta = json(201, criado);
    api.mockImplementation(async (url: string) => {
      if (url.endsWith("/role/all"))
        return json(200, [
          { id: "gestor", name: "Gestor", base: true, gerenciarPermissoesCursinho: true },
          { id: "admin", name: "Admin da plataforma", base: false },
        ]);
      return resposta;
    });
  });

  const criacoes = () =>
    api.mock.calls.filter(([, init]) => init.method === "POST").map(([, init]) => JSON.parse(init.body));
  const botao = () => screen.getByRole("button", { name: "Confirmar cadastro" });
  const preencher = async (email: string) => {
    render(<ModalCreatePrepCourse isOpen onSuccess={onSuccess} />);
    fireEvent.click(await screen.findByRole("checkbox", { name: "Gestor" }));
    fireEvent.change(screen.getByLabelText(/E-mail do representante/), { target: { value: email } });
    fireEvent.change(screen.getByLabelText(/Geolocalização/), { target: { value: "Semear" } });
    fireEvent.click(await screen.findByText("Cursinho Semear", {}, { timeout: 3000 }));
  };

  it("⚠️ envia o e-mail e os perfis, e devolve o cursinho com o convite", async () => {
    await preencher(" bia@x.com ");
    fireEvent.click(botao());
    await waitFor(() => expect(onSuccess).toHaveBeenCalledWith(criado));
    expect(criacoes()).toEqual([
      { geoId: "g1", representativeEmail: "bia@x.com", roleIds: ["gestor"] },
    ]);
    expect(toast.success).toHaveBeenCalledWith(expect.stringContaining("bia@x.com"));
  });

  it("só oferece perfis base", async () => {
    await preencher("bia@x.com");
    expect(screen.queryByText("Admin da plataforma")).toBeNull();
  });

  it("e-mail inválido não envia", async () => {
    await preencher("bia");
    fireEvent.click(botao());
    expect(criacoes()).toEqual([]);
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("⚠️ mudar o texto da geolocalização desfaz a escolha", async () => {
    await preencher("bia@x.com");
    expect(botao()).toBeEnabled();
    fireEvent.change(screen.getByLabelText(/Geolocalização/), { target: { value: "Outro" } });
    expect(botao()).toBeDisabled();
  });

  it("ativa em outro cursinho: popup só informa, e o digitado continua", async () => {
    resposta = json(409, {
      message: "não",
      code: "ACTIVE_IN_ANOTHER_PREP_COURSE",
      prepCourseName: "Cursinho Y",
    });
    await preencher("bia@x.com");
    fireEvent.click(botao());
    const popup = within(await screen.findByRole("alertdialog"));
    expect(screen.getByRole("alertdialog")).toHaveTextContent(/outro cursinho: Cursinho Y/);
    fireEvent.click(popup.getByRole("button", { name: "Entendi" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(screen.getByLabelText(/E-mail do representante/)).toHaveValue("bia@x.com");
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("outra recusa: mostra o motivo da api", async () => {
    resposta = json(400, { message: ["Perfil inválido", "Outro"] });
    await preencher("bia@x.com");
    fireEvent.click(botao());
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Perfil inválido. Outro"));
    expect(onSuccess).not.toHaveBeenCalled();
  });
});
