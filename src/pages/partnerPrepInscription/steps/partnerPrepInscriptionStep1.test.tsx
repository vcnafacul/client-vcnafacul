import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PartnerPrepInscriptionStep1 } from "./partnerPrepInscriptionStep1";

/*
  tickets/065-03: o telefone de emergência é opcional. A tela o mostrava com
  asterisco, e um número pela metade passava.
*/
// A caixa de seleção (Radix) mede o próprio tamanho; o jsdom não tem ResizeObserver.
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);

const preenchido = {
  firstName: "Ana",
  lastName: "Souza",
  socialName: "",
  email: "ana@x.com",
  whatsapp: "16999990000",
  birthday: new Date("2000-05-10T12:00:00"),
  cpf: "529.982.247-25",
};

const montar = (urgencyPhone?: string) => {
  const updateData = vi.fn();
  render(
    <PartnerPrepInscriptionStep1
      description="Informações Pessoais"
      updateData={updateData}
      currentData={{ ...preenchido, urgencyPhone }}
    />,
  );
  return updateData;
};

const continuar = () => fireEvent.click(screen.getByRole("button", { name: "Continuar" }));

describe("PartnerPrepInscriptionStep1 — telefone de emergência (065-03)", () => {
  it("o rótulo diz que é opcional, sem asterisco", () => {
    montar();
    expect(screen.getByText("Telefone para emergências (opcional)")).toBeTruthy();
    expect(screen.queryByText(/Telefone para Emergências\*/i)).toBeNull();
  });

  it("avança com o campo vazio, e o telefone vai como undefined", async () => {
    const updateData = montar();
    continuar();

    await waitFor(() => expect(updateData).toHaveBeenCalledTimes(1));
    expect(updateData.mock.calls[0][0].urgencyPhone).toBeUndefined();
  });

  it("⚠️ número pela metade não avança", async () => {
    const updateData = montar("169");
    continuar();

    expect(
      await screen.findByText(
        "Número incompleto. Informe o DDD e o número.",
      ),
    ).toBeTruthy();
    expect(updateData).not.toHaveBeenCalled();
  });

  it("igual ao WhatsApp não avança", async () => {
    const updateData = montar("16999990000");
    continuar();

    expect(
      await screen.findByText("O telefone de emergência não pode ser igual ao WhatsApp"),
    ).toBeTruthy();
    expect(updateData).not.toHaveBeenCalled();
  });

  it("número completo e diferente avança, com o valor", async () => {
    const updateData = montar("16988880000");
    continuar();

    await waitFor(() => expect(updateData).toHaveBeenCalledTimes(1));
    expect(updateData.mock.calls[0][0].urgencyPhone).toBe("(16) 98888-0000");
  });
});

describe("PartnerPrepInscriptionStep1 — sem dados anteriores (073/04)", () => {
  const vazio = (extra: object = {}) => {
    const updateData = vi.fn();
    render(
      <PartnerPrepInscriptionStep1
        description="Informações Pessoais"
        updateData={updateData}
        currentData={{ ...preenchido, birthday: undefined, ...extra }}
      />,
    );
    return updateData;
  };

  it("⚠️ a data de nascimento abre vazia e é obrigatória", async () => {
    const updateData = vazio();
    expect(screen.getByText("Selecionar data")).toBeTruthy();
    continuar();

    expect(
      await screen.findByText("Por favor, preencha a sua data de nascimento"),
    ).toBeTruthy();
    expect(updateData).not.toHaveBeenCalled();
  });

  it("sem nome social, o campo começa desligado", () => {
    vazio({ socialName: undefined });
    expect((screen.getByLabelText("Nome Social") as HTMLInputElement).disabled).toBe(true);
  });

  it("com a data preenchida, envia a mesma data", async () => {
    const updateData = vazio({ birthday: preenchido.birthday });
    continuar();
    await waitFor(() => expect(updateData).toHaveBeenCalledTimes(1));
    expect(updateData.mock.calls[0][0].birthday).toEqual(preenchido.birthday);
  });

  it("⚠️ clicar no dia já escolhido só confirma: a data não se perde", async () => {
    const updateData = vazio({ birthday: preenchido.birthday });
    fireEvent.click(screen.getByText("10/05/2000"));
    const dia = document.querySelector<HTMLElement>('[role="dialog"] [data-selected="true"] button');
    expect(dia).not.toBeNull();
    fireEvent.click(dia!);
    continuar();

    await waitFor(() => expect(updateData).toHaveBeenCalledTimes(1));
    expect(updateData.mock.calls[0][0].birthday).toEqual(preenchido.birthday);
  });
});
