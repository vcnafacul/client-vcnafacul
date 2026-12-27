import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Step2 from "./step2";
import { UserRegister } from "@/types/user/userRegister";

vi.mock("@/hooks/useToastAsync", () => ({
  useToastAsync: () => ({ action }: { action: () => Promise<void> }) => action(),
}));
// o select e o calendário abrem em portal; aqui só importa o valor escolhido
vi.mock("@/components/ui/options-select", () => ({
  OptionsSelect: ({ id, onValueChange }: { id: string; onValueChange: (v: unknown) => void }) => (
    <button type="button" id={id} onClick={() => onValueChange(id === "gender" ? 1 : "SP")} />
  ),
}));
vi.mock("@/components/ui/date-picker", () => ({
  DatePicker: ({ onChange }: { onChange: (d: Date) => void }) => (
    <button type="button" id="birthday" onClick={() => onChange(new Date(2000, 4, 10))} />
  ),
}));

// O checkbox do Radix (nome social) mede o próprio tamanho; o jsdom não tem
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

const montar = (props: Partial<Parameters<typeof Step2>[0]> = {}) =>
  render(
    <Step2
      dataUser={{} as UserRegister}
      next={vi.fn()}
      onRegister={vi.fn()}
      {...props}
    />,
  );

describe("Step2 do cadastro — reuso no cadastro pelo Google", () => {
  it("com back (cadastro normal): tem Voltar", () => {
    montar({ back: vi.fn() });
    expect(screen.getByText("Voltar")).toBeTruthy();
  });

  it("⚠️ sem back (cadastro pelo Google): não tem Voltar", () => {
    montar();
    expect(screen.queryByText("Voltar")).toBeNull();
  });

  it("valoresIniciais preenchem nome e sobrenome", () => {
    const { container } = montar({
      valoresIniciais: { firstName: "Ana", lastName: "Silva" },
    });
    expect((container.querySelector("#firstName") as HTMLInputElement).value).toBe("Ana");
    expect((container.querySelector("#lastName") as HTMLInputElement).value).toBe("Silva");
  });

  it("⚠️ telefone preenchido pelo navegador com +55 perde o código do país (079)", () => {
    const { container } = montar();
    const telefone = container.querySelector("#phone") as HTMLInputElement;
    fireEvent.change(telefone, { target: { value: "+55 11 98888-0000" } });
    expect(telefone.value).toBe("(11) 98888-0000");
  });

  it("⚠️ envio válido: telefone só com dígitos e nome aparado (079)", async () => {
    const onRegister = vi.fn().mockResolvedValue(undefined);
    const next = vi.fn();
    const { container } = montar({ onRegister, next });
    const campo = (id: string) => container.querySelector(`#${id}`)!;
    fireEvent.change(campo("firstName"), { target: { value: " Ana " } });
    fireEvent.change(campo("lastName"), { target: { value: "Silva" } });
    fireEvent.change(campo("phone"), { target: { value: "+55 11 98888-0000" } });
    fireEvent.change(campo("city"), { target: { value: "São Paulo" } });
    for (const id of ["gender", "birthday", "state"]) fireEvent.click(campo(id));
    fireEvent.click(container.querySelector('[name="lgpd"]')!);
    fireEvent.click(screen.getByText("Cadastrar"));

    await waitFor(() => expect(onRegister).toHaveBeenCalledTimes(1));
    expect(onRegister.mock.calls[0][0]).toMatchObject({
      firstName: "Ana",
      lastName: "Silva",
      phone: "11988880000",
    });
  });

  it("telefone sem DDD e nome só com espaços: erro no campo, sem enviar (079)", async () => {
    const onRegister = vi.fn();
    const { container } = montar({ onRegister });
    fireEvent.change(container.querySelector("#firstName")!, { target: { value: "   " } });
    fireEvent.change(container.querySelector("#phone")!, { target: { value: "98888-0000" } });
    fireEvent.click(screen.getByText("Cadastrar"));

    await waitFor(() => expect(screen.getByText(/telefone com DDD/)).toBeTruthy());
    expect(screen.getByText("Informe seu nome.")).toBeTruthy();
    expect(onRegister).not.toHaveBeenCalled();
  });
});
