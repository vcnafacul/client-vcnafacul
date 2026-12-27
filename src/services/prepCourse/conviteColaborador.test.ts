import fetchWrapper from "@/utils/fetchWrapper";
import { convitesColaborador } from "@/services/urls";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  aceitarConvite,
  buscarConvitePorToken,
  criarConvite,
  trocarFuncaoDoConvite,
} from "./conviteColaborador";

vi.mock("@/utils/fetchWrapper", () => ({ default: vi.fn() }));
const mockedFetch = vi.mocked(fetchWrapper);
const resposta = (status: number, corpo: unknown = {}) =>
  ({ status, json: async () => corpo }) as unknown as Response;

beforeEach(() => mockedFetch.mockReset());

const dados = {
  firstName: "Ana",
  lastName: "Souza",
  useSocialName: false,
  phone: "11988880000",
};

describe("conviteColaborador (convite 04)", () => {
  it("a lista de erros da validação vira uma frase só", async () => {
    mockedFetch.mockResolvedValue(
      resposta(400, { message: ["dados.Informe o nome", "dados.Informe o telefone"] }),
    );

    await expect(aceitarConvite("t", "l", dados)).rejects.toThrow(
      "dados.Informe o nome. dados.Informe o telefone",
    );
  });

  it("por-token é público — sem Authorization", async () => {
    mockedFetch.mockResolvedValue(resposta(200, { funcoes: ["Professor"] }));

    await buscarConvitePorToken("a/b");

    const [url, init] = mockedFetch.mock.calls[0];
    expect(url).toBe(`${convitesColaborador}/por-token/a%2Fb`);
    expect(init?.headers).toBeUndefined();
  });

  it("⚠️ aceitar: o token do CONVITE vai no corpo; quem autentica é o login", async () => {
    // O token do convite não autentica nada (card 01).
    mockedFetch.mockResolvedValue(resposta(201));

    await aceitarConvite("do-convite", "do-login", dados);

    const [url, init] = mockedFetch.mock.calls[0];
    expect(url).toBe(`${convitesColaborador}/aceitar`);
    expect((init?.headers as Record<string, string>).Authorization).toBe(
      "Bearer do-login",
    );
    expect(JSON.parse(init?.body as string)).toEqual({
      token: "do-convite",
      dados,
    });
  });

  it("a recusa traz a mensagem do servidor", async () => {
    mockedFetch.mockResolvedValue(
      resposta(403, { message: "Este convite foi enviado para ana@x.com." }),
    );

    await expect(aceitarConvite("t", "l", dados)).rejects.toThrow(
      "Este convite foi enviado para ana@x.com.",
    );
  });
});

describe("conviteColaborador — várias funções (066/08b)", () => {
  it("⚠️ por-token com a lista: `funcao` vira a frase com todas", async () => {
    mockedFetch.mockResolvedValue(
      resposta(200, {
        funcoes: ["Coordenador", "Monitor", "Professor"],
      }),
    );
    const c = await buscarConvitePorToken("t");
    expect(c.funcao).toBe("Coordenador, Monitor e Professor");
  });

  it("⚠️ por-token: o erro leva o status, e o cadastro pelo Google depende dele (079)", async () => {
    mockedFetch.mockResolvedValue(resposta(404, { message: "Convite não encontrado." }));
    await expect(buscarConvitePorToken("t")).rejects.toMatchObject({
      status: 404,
      message: "Convite não encontrado.",
    });
  });

  it("por-token com uma função: só ela", async () => {
    mockedFetch.mockResolvedValue(resposta(200, { funcoes: ["Professor"] }));
    expect((await buscarConvitePorToken("t")).funcao).toBe("Professor");
  });

  it("criar e trocar mandam roleIds", async () => {
    mockedFetch.mockResolvedValue(resposta(201, {}));
    await criarConvite("tk", "a@x.com", ["r1", "r2"]);
    expect(JSON.parse(mockedFetch.mock.calls[0][1]?.body as string)).toEqual({
      email: "a@x.com",
      roleIds: ["r1", "r2"],
    });
    mockedFetch.mockResolvedValue(resposta(200, {}));
    await trocarFuncaoDoConvite("tk", "cv1", ["r2"]);
    expect(JSON.parse(mockedFetch.mock.calls[1][1]?.body as string)).toEqual({
      roleIds: ["r2"],
    });
  });
});
