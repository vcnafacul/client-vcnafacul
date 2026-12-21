import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AccountForm } from "@/components/organisms/accountForm";
import { UserMe } from "@/types/user/userMe";

/*
  tickets/068 07: com matrícula ativa, o cadastro fica com o cursinho — "Meu
  perfil" mostra os dados, mas não edita nem salva, e não oferece "pedir
  alteração".
*/
const usuario = (cadastroBloqueado?: boolean) =>
  ({
    id: "u1",
    firstName: "Ana",
    lastName: "Souza",
    socialName: "",
    useSocialName: false,
    gender: 1,
    birthday: "2000-05-10T12:00:00.000Z",
    phone: "16999990000",
    city: "São Carlos",
    state: "SP",
    about: "Estudante",
    email: "ana@x.com",
    collaborator: false,
    cadastroBloqueado,
  }) as unknown as UserMe;

const abrir = (cadastroBloqueado?: boolean) =>
  render(
    <AccountForm update={() => {}} userAccount={usuario(cadastroBloqueado)} />,
  );

const desabilitado = (el: HTMLElement) => el.matches(":disabled");

describe('"Meu perfil" com matrícula ativa (068/07)', () => {
  it("bloqueado: aviso, todos os campos desabilitados e sem salvar", () => {
    abrir(true);
    expect(
      screen.getByText(
        /Enquanto sua matrícula estiver ativa, seus dados cadastrais são mantidos pelo cursinho/,
      ),
    ).toBeTruthy();
    // todo controle do formulário (inputs, textarea, selects e checkbox, que são botões)
    const controles = [
      ...document.querySelectorAll("form input, form textarea, form button"),
    ] as HTMLElement[];
    expect(controles.length).toBeGreaterThan(5);
    expect(controles.filter((c) => !desabilitado(c))).toEqual([]);
    expect(screen.queryByRole("button", { name: /Salvar/ })).toBeNull();
    expect(screen.queryByText(/pedir/i)).toBeNull();

    // o Radix Select abre no pointerdown, que o fieldset disabled não barra
    // o jsdom não tem PointerEvent: o pointerType vai à mão, como o Chrome manda
    const pointerDown = new MouseEvent("pointerdown", {
      bubbles: true,
      button: 0,
    });
    Object.defineProperty(pointerDown, "pointerType", { value: "mouse" });
    act(() => {
      document.getElementById("gender")!.dispatchEvent(pointerDown);
    });
    expect(screen.queryByRole("option")).toBeNull();
  });

  it("liberado (sem matrícula ativa): igual a hoje", () => {
    abrir(false);
    expect(screen.queryByText(/mantidos pelo cursinho/)).toBeNull();
    expect(
      desabilitado(screen.getByLabelText("Sobrenome", { exact: false })),
    ).toBe(false);
    expect(screen.getByRole("button", { name: /Salvar/ })).toBeTruthy();
  });
});
