import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useCepDoMapa } from "./useCepDoMapa";

const montar = (cepInicial?: string) => {
  const aoDigitar = vi.fn();
  const hook = renderHook(({ cep }) => useCepDoMapa(cep, cepInicial, aoDigitar), {
    initialProps: { cep: undefined as string | undefined },
  });
  return { ...hook, aoDigitar };
};

describe("useCepDoMapa (pin do Localiza Cursinho)", () => {
  it("CEP que já veio carregado (voltar de etapa, abrir a edição) não conta como digitado", () => {
    const { rerender, aoDigitar } = montar("13560000");
    rerender({ cep: "13560000" });
    expect(aoDigitar).not.toHaveBeenCalled();
  });

  it("CEP digitado chama aoDigitarCep uma vez", () => {
    const { rerender, aoDigitar } = montar("13560000");
    rerender({ cep: "1356" });
    rerender({ cep: "01310100" });
    rerender({ cep: "01310100" });
    expect(aoDigitar).toHaveBeenCalledTimes(1);
    expect(aoDigitar).toHaveBeenCalledWith("01310100", expect.any(Function));
  });

  it("CEP preenchido pelo clique no mapa não conta como digitado", () => {
    const { result, rerender, aoDigitar } = montar();
    result.current.marcarCepConhecido("01310100");
    rerender({ cep: "01310100" });
    expect(aoDigitar).not.toHaveBeenCalled();
  });

  it("dois cliques seguidos: só a resposta do último vale", () => {
    const { result } = montar();
    const primeiro = result.current.novaConsultaDoMapa();
    const segundo = result.current.novaConsultaDoMapa();
    expect(primeiro()).toBe(false);
    expect(segundo()).toBe(true);
  });

  it("clique depois de digitar: a resposta do CEP digitado é descartada", () => {
    const { result, rerender, aoDigitar } = montar();
    rerender({ cep: "01310100" });
    const ehAtualDoCep = aoDigitar.mock.calls[0][1] as () => boolean;
    expect(ehAtualDoCep()).toBe(true);
    result.current.novaConsultaDoMapa();
    expect(ehAtualDoCep()).toBe(false);
  });

  it("CEP digitado depois de um clique: a resposta do clique é descartada", () => {
    const { result, rerender, aoDigitar } = montar();
    const ehAtualDoClique = result.current.novaConsultaDoMapa();
    rerender({ cep: "01310100" });
    expect(aoDigitar).toHaveBeenCalledTimes(1);
    expect(ehAtualDoClique()).toBe(false);
  });
});
