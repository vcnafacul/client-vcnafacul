import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const t = vi.hoisted(() => ({ loading: vi.fn(() => "id"), update: vi.fn(), dismiss: vi.fn() }));
vi.mock("@/lib/toast", () => ({ toast: t }));

import { useToastAsync } from "./useToastAsync";

describe("useToastAsync", () => {
  beforeEach(() => {
    t.loading.mockClear();
    t.update.mockClear();
    t.dismiss.mockClear();
  });

  // tickets/070: carregar a tela não mostra "carregado com sucesso"; o carregando some.
  it("sem successMessage (carregar a tela): tira o carregando, sem aviso de sucesso", async () => {
    const { result } = renderHook(() => useToastAsync());
    const onSuccess = vi.fn();
    await result.current({ action: async () => [1, 2], loadingMessage: "Carregando...", onSuccess });

    expect(t.loading).toHaveBeenCalledWith("Carregando...");
    expect(t.dismiss).toHaveBeenCalledWith("id");
    expect(t.update).not.toHaveBeenCalled();
    expect(onSuccess).toHaveBeenCalledWith([1, 2]);
  });

  it("com successMessage (salvar, enviar): troca o carregando pelo aviso de sucesso", async () => {
    const { result } = renderHook(() => useToastAsync());
    await result.current({ action: async () => {}, loadingMessage: "Salvando...", successMessage: "Salvo!" });

    expect(t.update).toHaveBeenCalledWith("id", expect.objectContaining({ render: "Salvo!", type: "success" }));
    expect(t.dismiss).not.toHaveBeenCalled();
  });

  it("erro: troca o carregando pelo aviso de erro", async () => {
    const { result } = renderHook(() => useToastAsync());
    await result.current({
      action: async () => {
        throw new Error("falhou");
      },
      loadingMessage: "Carregando...",
    });

    expect(t.update).toHaveBeenCalledWith("id", expect.objectContaining({ render: "falhou", type: "error" }));
  });
});
