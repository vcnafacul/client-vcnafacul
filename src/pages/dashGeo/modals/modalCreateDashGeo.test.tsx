import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "@/store/auth";
import { TypeMarker } from "@/types/map/marker";

vi.mock("@/components/molecules/mapBox", () => ({ default: () => null }));
vi.mock("@/components/molecules/googleMapsProvider/LocationAutocomplete", () => ({
  LocationAutocomplete: () => null,
}));
vi.mock("@/services/geolocation/fetchAddressByCep", () => ({
  fetchAddressByCep: vi.fn(() => new Promise(() => {})),
}));

import ModalCreateDashGeo from "./modalCreateDashGeo";

const createGeo = vi.fn();
const digitar = (rotulo: string | RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(rotulo), { target: { value } });

/** Tudo o que é obrigatório, menos o telefone de quem cadastra. */
const abrirPreenchido = () => {
  render(
    <ModalCreateDashGeo isOpen type={TypeMarker.univPublic} handleClose={vi.fn()} createGeo={createGeo} />,
  );
  digitar("Nome", "Universidade X");
  digitar("Sigla:", "UX");
  digitar("Campus:", "Centro");
  digitar("Cep:", "13560001");
  digitar("Logradouro", "Rua A");
  digitar("Numero", "10");
  digitar("Bairro", "Centro");
  digitar("Municipio", "São Carlos");
};

describe("criar no Localiza Cursinho: quem cadastra (073/07b)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState((s) => ({
      data: { ...s.data, token: "t", user: { email: "ana@x.com", nickname: "Aninha" } },
    }));
  });

  it("sem telefone na conta, o formulário pede e não envia sem ele", async () => {
    abrirPreenchido();
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(await screen.findByText("Informe seu telefone.")).toBeInTheDocument();
    expect(createGeo).not.toHaveBeenCalled();
  });

  it("telefone incompleto é recusado", async () => {
    abrirPreenchido();
    digitar(/^Seu telefone/, "1199");
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(await screen.findByText(/^Informe o telefone com DDD/)).toBeInTheDocument();
  });

  // dígito a mais é cortado e o +55 colado sai: o que aparece é o que vai
  it.each(["11987654321", "+55 11 98765-4321", "(11) 98765-43219"])("envia apelido, e-mail da conta e só os dígitos do telefone (%s)", async (telefone) => {
    abrirPreenchido();
    fireEvent.click(screen.getByLabelText("Estado"));
    fireEvent.click(await screen.findByRole("option", { name: /São Paulo/ }));
    digitar(/^Seu telefone/, telefone);
    expect(screen.getByLabelText(/^Seu telefone/)).toHaveValue("(11) 98765-4321");
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(createGeo).toHaveBeenCalled());
    expect(createGeo.mock.calls[0][0]).toMatchObject({
      userFullName: "Aninha",
      userEmail: "ana@x.com",
      userPhone: "11987654321",
    });
  });
});
