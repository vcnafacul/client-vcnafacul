import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Step2 from "./step2";
import { UserRegister } from "@/types/user/userRegister";

vi.mock("@/hooks/useToastAsync", () => ({
  useToastAsync:
    () =>
    ({ action, onSuccess }: { action: () => Promise<void>; onSuccess: () => void }) =>
      action().then(onSuccess),
}));

// O checkbox do Radix mede o próprio tamanho; o jsdom não tem
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

const montar = (props: Partial<Parameters<typeof Step2>[0]> = {}) => {
  const onRegister = vi.fn().mockResolvedValue(undefined);
  const next = vi.fn();
  render(
    <Step2
      dataUser={{ email: "ana@x.com", password: "Senha@123" } as UserRegister}
      next={next}
      onRegister={onRegister}
      {...props}
    />,
  );
  return { onRegister, next };
};

const campo = (nome: RegExp) => screen.getByRole("textbox", { name: nome });
const digitar = (nome: RegExp, value: string) =>
  fireEvent.change(campo(nome), { target: { value } });
const marcar = (nome: RegExp) =>
  fireEvent.click(screen.getByRole("checkbox", { name: nome }));
const cadastrar = () => fireEvent.click(screen.getByText("Cadastrar"));

describe("Step2 do cadastro — a conta (073/06)", () => {
  it("com back (cadastro normal) tem Voltar; sem (cadastro pelo Google), não", () => {
    const { unmount } = render(
      <Step2 dataUser={{} as UserRegister} next={vi.fn()} onRegister={vi.fn()} back={vi.fn()} />,
    );
    expect(screen.getByText("Voltar")).toBeTruthy();
    unmount();
    montar();
    expect(screen.queryByText("Voltar")).toBeNull();
  });

  it("⚠️ pede só o apelido, em branco mesmo com o nome do Google", () => {
    montar({ valoresIniciais: { firstName: "Ana", lastName: "Silva" } });
    expect(screen.getAllByRole("textbox")).toHaveLength(1);
    expect(campo(/Apelido/)).toHaveValue("");
  });

  it("⚠️ envia apelido, 14 anos e termos, com o email e a senha do passo 1", async () => {
    const { onRegister, next } = montar({ valoresIniciais: { firstName: "Ana" } });
    digitar(/Apelido/, " Aninha ");
    marcar(/14 anos/);
    marcar(/termos de uso/);
    cadastrar();

    await waitFor(() => expect(next).toHaveBeenCalled());
    expect(onRegister).toHaveBeenCalledWith({
      email: "ana@x.com",
      password: "Senha@123",
      nickname: "Aninha",
      isAtLeast14: true,
      lgpd: true,
    });
  });

  it("sem marcar as caixas: não envia e mostra os dois erros", async () => {
    const { onRegister } = montar();
    digitar(/Apelido/, "Aninha");
    cadastrar();
    expect(await screen.findByText(/precisa ter 14 anos ou mais/)).toBeTruthy();
    expect(screen.getByText(/deve aceitar os termos/)).toBeTruthy();
    expect(onRegister).not.toHaveBeenCalled();
  });

  it.each([
    ["vazio", "   ", "Informe seu apelido."],
    ["com mais de 30", "a".repeat(31), "Use até 30 caracteres."],
  ])("apelido %s: erro no campo, sem enviar", async (_, valor, erro) => {
    const { onRegister } = montar();
    digitar(/Apelido/, valor);
    marcar(/14 anos/);
    marcar(/termos de uso/);
    cadastrar();
    expect(await screen.findByText(erro)).toBeTruthy();
    expect(onRegister).not.toHaveBeenCalled();
  });

  it("abrir os termos não marca a caixa", () => {
    montar();
    fireEvent.click(screen.getByRole("link", { name: "termos de uso" }));
    expect(screen.getByRole("checkbox", { name: /termos de uso/ })).not.toBeChecked();
  });
});

describe("Step2 pelo convite — também os dados do colaborador (073/06, 079)", () => {
  const convite = {
    pedeDadosDoColaborador: true,
    valoresIniciais: { firstName: "Ana", lastName: "Silva" },
  };

  it("nome e sobrenome vêm do Google; telefone vai só com dígitos, sem o +55", async () => {
    const { onRegister } = montar(convite);
    expect(campo(/^Nome/)).toHaveValue("Ana");
    expect(campo(/Sobrenome/)).toHaveValue("Silva");
    expect(campo(/Apelido/)).toHaveValue("");
    digitar(/Apelido/, "Aninha");
    digitar(/Telefone/, "+55 11 98888-0000");
    expect(campo(/Telefone/)).toHaveValue("(11) 98888-0000");
    marcar(/14 anos/);
    marcar(/termos de uso/);
    cadastrar();

    await waitFor(() => expect(onRegister).toHaveBeenCalledTimes(1));
    const enviado = onRegister.mock.calls[0][0];
    expect(enviado).toMatchObject({
      nickname: "Aninha",
      firstName: "Ana",
      lastName: "Silva",
      phone: "11988880000",
    });
    expect(enviado).not.toHaveProperty("socialName");
  });

  it("nome social: vai quando a pessoa usa", async () => {
    const { onRegister } = montar(convite);
    digitar(/Apelido/, "Aninha");
    marcar(/Usar nome social/);
    digitar(/Nome social/, "Nina");
    digitar(/Telefone/, "11988880000");
    marcar(/14 anos/);
    marcar(/termos de uso/);
    cadastrar();
    await waitFor(() => expect(onRegister).toHaveBeenCalledTimes(1));
    expect(onRegister.mock.calls[0][0]).toMatchObject({ socialName: "Nina" });
  });

  it("telefone sem DDD e nome só com espaços: erro no campo, sem enviar", async () => {
    const { onRegister } = montar(convite);
    digitar(/Apelido/, "Aninha");
    digitar(/^Nome/, "   ");
    digitar(/Telefone/, "98888-0000");
    marcar(/14 anos/);
    marcar(/termos de uso/);
    cadastrar();
    expect(await screen.findByText(/telefone com DDD/)).toBeTruthy();
    expect(screen.getByText("Informe seu nome.")).toBeTruthy();
    expect(onRegister).not.toHaveBeenCalled();
  });
});
