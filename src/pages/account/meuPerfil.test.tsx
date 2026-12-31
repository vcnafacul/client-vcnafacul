import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { toast } from "react-toastify";
import { beforeEach, describe, expect, it, vi } from "vitest";

/** 2026-10-19 — Meu perfil com menu lateral e seções. */
const m = vi.hoisted(() => ({
  me: vi.fn(),
  upload: vi.fn(),
  remover: vi.fn(),
  salvar: vi.fn(),
  apelido: vi.fn(),
  sessao: vi.fn(),
  push: true,
}));
vi.mock("@/store/auth", async (orig) => ({
  ...(await orig<typeof import("@/store/auth")>()),
  useAuthStore: () => ({ data: { token: "tk", permissao: {} }, updateAccount: m.sessao }),
}));
vi.mock("../../services/auth/me", () => ({ me: m.me }));
vi.mock("@/services/prepCourse/collaborator/update-my-data", () => ({
  updateMyCollaboratorData: m.salvar,
}));
vi.mock("../../services/auth/changeImageProfileCollaborator", () => ({
  changeImageProfileCollaborator: m.upload,
}));
vi.mock("../../services/auth/removeImageProfileCollaborator", () => ({
  removeImageProfileCollaborator: m.remover,
}));
vi.mock("../../services/prepCourse/collaborator/get-photo", () => ({
  getPhotoCollaborator: vi.fn().mockResolvedValue(new Blob(["x"], { type: "image/png" })),
  isLegacyPhotoKey: () => false,
}));
vi.mock("@/components/push/NotificacoesDoAparelho", () => ({
  NotificacoesDoAparelho: () => <p>bloco de notificações</p>,
}));
vi.mock("@/services/push/push", async (orig) => ({
  ...(await orig<typeof import("@/services/push/push")>()),
  pushHabilitado: () => m.push,
}));
vi.mock("./components/ModalEditFrentes", () => ({ ModalEditFrentes: () => null }));
vi.mock("../../services/auth/updateUser", () => ({ updateUser: m.apelido }));
vi.mock("./components/CollaboratorFrentesDisplay", () => ({
  CollaboratorFrentesDisplay: () => <p>lista de frentes</p>,
}));

import Account from ".";

const usuario = (colaborador: boolean, ativo = true) => ({
  id: "u1",
  nickname: "Aninha",
  firstName: "Ana",
  lastName: "Lima",
  socialName: "",
  useSocialName: false,
  email: "ana@x.com",
  phone: "11999999999",
  gender: 0,
  birthday: "2000-01-01T00:00:00.000Z",
  state: "SP",
  city: "São Paulo",
  about: "",
  collaborator: colaborador,
  // diferente da conta: as telas têm de mostrar este (tickets/074)
  dadosDoColaborador: colaborador
    ? {
        firstName: "Bia",
        lastName: "Reis",
        socialName: null,
        useSocialName: false,
        phone: "11988887777",
        ativo,
      }
    : undefined,
  collaboratorDescription: colaborador ? "Professora de Matemática" : null,
  collaboratorPhoto: colaborador ? "collaborators/a.png" : null,
  collaboratorFrentes: [],
  afinidades: [],
});

const montar = (url = "/meu-perfil") =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Account />
    </MemoryRouter>,
  );

const menuLateral = () =>
  screen.getAllByRole("tablist", { name: "Seções do perfil" }).find(
    (t) => t.getAttribute("aria-orientation") === "vertical",
  )!;

describe("Meu perfil — menu lateral", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.push = true;
    URL.createObjectURL = vi.fn(() => "blob:foto");
    URL.revokeObjectURL = vi.fn();
  });

  it("colaborador: quatro seções, abre em Conta; a foto fica em Colaborador", async () => {
    m.me.mockResolvedValue(usuario(true));
    montar();
    expect(await screen.findByRole("heading", { name: "Conta" })).toBeInTheDocument();
    const itens = within(menuLateral()).getAllByRole("tab").map((t) => t.textContent);
    expect(itens).toEqual([
      "Conta",
      "Colaborador",
      "Frentes de afinidade",
      "Notificações",
    ]);
    expect(screen.getByText("Foto de perfil")).not.toBeVisible();
    fireEvent.click(within(menuLateral()).getByRole("tab", { name: "Colaborador" }));
    expect(screen.getByText("Foto de perfil")).toBeVisible();
    expect(screen.getAllByText("Professora de Matemática").length).toBeGreaterThan(0);
  });

  it("estudante: só Conta e Notificações, sem foto", async () => {
    m.me.mockResolvedValue(usuario(false));
    montar();
    await screen.findByRole("heading", { name: "Conta" });
    const itens = within(menuLateral()).getAllByRole("tab").map((t) => t.textContent);
    expect(itens).toEqual(["Conta", "Notificações"]);
    expect(screen.queryByText("Foto de perfil")).toBeNull();
  });

  it("trocar de seção mostra só ela; ?secao= abre direto", async () => {
    m.me.mockResolvedValue(usuario(true));
    montar("/meu-perfil?secao=notificacoes");
    expect(await screen.findByText("bloco de notificações")).toBeVisible();
    expect(screen.getByRole("heading", { name: "Notificações" })).toBeVisible();
    fireEvent.click(within(menuLateral()).getByRole("tab", { name: "Frentes de afinidade" }));
    expect(screen.getByText("lista de frentes")).toBeVisible();
    expect(screen.getByText("bloco de notificações")).not.toBeVisible();
  });

  it("push desligado no ambiente: a seção explica, não fica vazia", async () => {
    m.push = false;
    m.me.mockResolvedValue(usuario(false));
    montar("/meu-perfil?secao=notificacoes");
    expect(await screen.findByText(/não estão disponíveis neste ambiente/)).toBeVisible();
  });

  it("a foto salva na hora em que é escolhida", async () => {
    m.me.mockResolvedValue(usuario(true));
    m.upload.mockResolvedValue("collaborators/nova.png");
    const { container } = montar();
    await screen.findByText("Foto de perfil");
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const arquivo = new File(["x"], "foto.png", { type: "image/png" });
    fireEvent.change(input, { target: { files: [arquivo] } });
    await waitFor(() => expect(m.upload).toHaveBeenCalledTimes(1));
    expect(m.upload.mock.calls[0][0]).toBeInstanceOf(FormData);
  });

  const removerFoto = async () => {
    m.me.mockResolvedValue(usuario(true));
    montar("/meu-perfil?secao=colaborador");
    fireEvent.click(await screen.findByRole("button", { name: "Remover imagem" }));
    fireEvent.click(await screen.findByRole("button", { name: "Excluir imagem" }));
    await waitFor(() => expect(m.remover).toHaveBeenCalledWith("tk"));
  };

  it("⚠️ remover a própria foto: confirma e a foto sai (096)", async () => {
    m.remover.mockResolvedValue(true);
    await removerFoto();
    await waitFor(() => expect(screen.queryByAltText("Foto de perfil")).toBeNull());
    expect(screen.queryByRole("button", { name: "Remover imagem" })).toBeNull();
  });

  it("falhou ao remover a foto: avisa, e a foto continua (096)", async () => {
    const erro = vi.spyOn(toast, "error").mockReturnValue("id");
    m.remover.mockRejectedValue(new Error("Não foi possível remover sua foto."));
    await removerFoto();
    await waitFor(() => expect(erro.mock.calls[0]?.[0]).toBe("Não foi possível remover sua foto."));
    expect(screen.getByAltText("Foto de perfil")).toBeInTheDocument();
    erro.mockRestore();
  });

  const naConta = () => within(document.getElementById("secao-dados")!);
  const campoApelido = () => naConta().getByRole("textbox", { name: /Apelido/, hidden: true });
  const abrirConta = async (dados: object = usuario(false)) => {
    m.me.mockResolvedValue(dados);
    montar();
    await screen.findByRole("heading", { name: "Conta" });
  };

  it("mudança não salva no apelido: ponto no item Conta, e o texto continua ao trocar de seção", async () => {
    await abrirConta(usuario(true));
    fireEvent.change(campoApelido(), { target: { value: "Nina" } });
    const conta = within(menuLateral()).getByRole("tab", { name: /Conta/ });
    expect(await within(conta).findByLabelText("alterações não salvas")).toBeInTheDocument();
    fireEvent.click(within(menuLateral()).getByRole("tab", { name: "Notificações" }));
    expect(campoApelido()).toHaveValue("Nina");
  });

  it("⚠️ Conta: só o apelido, editável com matrícula ativa; salva e muda o cabeçalho (073/06)", async () => {
    m.apelido.mockResolvedValue(undefined);
    await abrirConta({ ...usuario(false), cadastroBloqueado: true });
    expect(naConta().getAllByRole("textbox")).toHaveLength(1);
    expect(naConta().getByText(/matrícula são mantidos pelo cursinho/)).toBeVisible();
    expect(campoApelido()).toHaveValue("Aninha");
    expect(naConta().getByText("6/30")).toBeVisible();
    const salvar = naConta().getByRole("button", { name: "Salvar" });
    expect(salvar).toBeDisabled();

    fireEvent.change(campoApelido(), { target: { value: " Nina " } });
    await waitFor(() => expect(salvar).toBeEnabled());
    fireEvent.click(salvar);

    await waitFor(() => expect(screen.getAllByText("Nina").length).toBeGreaterThan(0));
    expect(m.apelido).toHaveBeenCalledWith("tk", { nickname: "Nina" });
    // o cabeçalho do site lê o apelido da sessão
    expect(m.sessao).toHaveBeenCalledWith({ email: "ana@x.com", nickname: "Nina" });
    await waitFor(() => expect(salvar).toBeDisabled());
  });

  it.each([
    ["vazio", "   ", "Informe seu apelido."],
    ["de 1 letra", "A", "Use pelo menos 2 caracteres."],
    ["de 1 emoji", "👍", "Use pelo menos 2 caracteres."],
    ["com mais de 30", "a".repeat(31), "Use até 30 caracteres."],
  ])("apelido %s: erro no campo, sem salvar", async (_, valor, erro) => {
    await abrirConta();
    fireEvent.change(campoApelido(), { target: { value: valor } });
    const salvar = naConta().getByRole("button", { name: "Salvar" });
    await waitFor(() => expect(salvar).toBeEnabled());
    fireEvent.click(salvar);
    expect(await naConta().findByText(erro)).toBeVisible();
    expect(m.apelido).not.toHaveBeenCalled();
  });

  it("falhou ao salvar o apelido: o que foi digitado fica", async () => {
    m.apelido.mockRejectedValue(new Error("caiu"));
    await abrirConta();
    fireEvent.change(campoApelido(), { target: { value: "Nina" } });
    const salvar = naConta().getByRole("button", { name: "Salvar" });
    await waitFor(() => expect(salvar).toBeEnabled());
    fireEvent.click(salvar);
    await waitFor(() => expect(m.apelido).toHaveBeenCalled());
    await waitFor(() => expect(salvar).toBeEnabled());
    expect(campoApelido()).toHaveValue("Nina");
    expect(m.sessao).not.toHaveBeenCalled();
  });

  const naSecao = () => within(document.getElementById("secao-colaborador")!);
  const abrirColaborador = async (dados = usuario(true)) => {
    m.me.mockResolvedValue(dados);
    montar("/meu-perfil?secao=colaborador");
    await screen.findByRole("heading", { name: "Colaborador" });
  };

  it("⚠️ colaborador inativo: sem a seção, mesmo com `collaborator: true`", async () => {
    m.me.mockResolvedValue(usuario(true, false));
    montar("/meu-perfil?secao=colaborador");
    await screen.findByRole("heading", { name: "Conta" });
    expect(within(menuLateral()).queryByRole("tab", { name: "Colaborador" })).toBeNull();
    expect(screen.queryByText("Foto de perfil")).toBeNull();
    // e aparece com o apelido
    expect(screen.getAllByText("Aninha").length).toBeGreaterThan(0);
  });

  it("Colaborador: parte dos dados do colaborador, salva e atualiza o cabeçalho", async () => {
    m.salvar.mockResolvedValue({
      firstName: "Beatriz",
      lastName: "Reis",
      socialName: null,
      useSocialName: false,
      phone: "11988887777",
    });
    await abrirColaborador();
    expect(screen.getAllByText("Bia Reis").length).toBeGreaterThan(0);
    const nome = naSecao().getByRole("textbox", { name: /^Nome/ });
    expect(nome).toHaveValue("Bia");
    expect(naSecao().getByRole("textbox", { name: /Telefone/ })).toHaveValue("(11) 98888-7777");
    const salvar = naSecao().getByRole("button", { name: "Salvar" });
    expect(salvar).toBeDisabled();

    fireEvent.change(nome, { target: { value: " Beatriz " } });
    const aba = within(menuLateral()).getByRole("tab", { name: /Colaborador/ });
    expect(await within(aba).findByLabelText("alterações não salvas")).toBeInTheDocument();
    fireEvent.click(salvar);

    await waitFor(() => expect(screen.getAllByText("Beatriz Reis").length).toBeGreaterThan(0));
    expect(m.salvar).toHaveBeenCalledWith("tk", {
      firstName: "Beatriz",
      lastName: "Reis",
      useSocialName: false,
      phone: "11988887777",
    });
    await waitFor(() => expect(within(aba).queryByLabelText("alterações não salvas")).toBeNull());
    expect(salvar).toBeDisabled();
  });

  it("falhou ao salvar: o que foi digitado fica, com o aviso de não salvo", async () => {
    m.salvar.mockRejectedValue(new Error("Só colaboradores ativos"));
    await abrirColaborador();
    const nome = naSecao().getByRole("textbox", { name: /^Nome/ });
    fireEvent.change(nome, { target: { value: "Beatriz" } });
    const salvar = naSecao().getByRole("button", { name: "Salvar" });
    await waitFor(() => expect(salvar).toBeEnabled());
    fireEvent.click(salvar);
    await waitFor(() => expect(m.salvar).toHaveBeenCalled());
    await waitFor(() => expect(salvar).toBeEnabled());
    expect(nome).toHaveValue("Beatriz");
    expect(screen.getAllByText("Bia Reis").length).toBeGreaterThan(0);
  });

  it("com matrícula ativa, a seção Colaborador continua editável", async () => {
    await abrirColaborador({ ...usuario(true), cadastroBloqueado: true } as ReturnType<typeof usuario>);
    const nome = naSecao().getByRole("textbox", { name: /^Nome/ });
    expect(nome).toBeEnabled();
    fireEvent.change(nome, { target: { value: "Beatriz" } });
    await waitFor(() => expect(naSecao().getByRole("button", { name: "Salvar" })).toBeEnabled());
  });

  const comNomeSocial = (useSocialName: boolean) => {
    const u = usuario(true);
    return {
      ...u,
      dadosDoColaborador: { ...u.dadosDoColaborador!, socialName: "Bela", useSocialName },
    } as unknown as ReturnType<typeof usuario>;
  };

  it("nome social: vale no cabeçalho e vai no envio", async () => {
    m.salvar.mockResolvedValue({
      firstName: "Bia",
      lastName: "Reis",
      socialName: "Belinha",
      useSocialName: true,
      phone: "11988887777",
    });
    await abrirColaborador(comNomeSocial(true));
    expect(screen.getAllByText("Bela Reis").length).toBeGreaterThan(0);
    const social = naSecao().getByRole("textbox", { name: /Nome social/ });
    expect(social).toHaveValue("Bela");
    fireEvent.change(social, { target: { value: "Belinha" } });
    const salvar = naSecao().getByRole("button", { name: "Salvar" });
    await waitFor(() => expect(salvar).toBeEnabled());
    fireEvent.click(salvar);
    await waitFor(() => expect(screen.getAllByText("Belinha Reis").length).toBeGreaterThan(0));
    expect(m.salvar.mock.calls[0][1]).toMatchObject({ socialName: "Belinha", useSocialName: true });
  });

  it("⚠️ nome social guardado e sem uso: mudar o telefone não o apaga; e os campos travam no envio", async () => {
    let responder!: (v: unknown) => void;
    m.salvar.mockReturnValue(new Promise((r) => (responder = r)));
    await abrirColaborador(comNomeSocial(false));
    expect(screen.getAllByText("Bia Reis").length).toBeGreaterThan(0);
    const telefone = naSecao().getByRole("textbox", { name: /Telefone/ });
    fireEvent.change(telefone, { target: { value: "11977776666" } });
    const salvar = naSecao().getByRole("button", { name: "Salvar" });
    await waitFor(() => expect(salvar).toBeEnabled());
    fireEvent.click(salvar);

    await waitFor(() => expect(telefone).toBeDisabled());
    const enviado = {
      firstName: "Bia",
      lastName: "Reis",
      socialName: "Bela",
      useSocialName: false,
      phone: "11977776666",
    };
    expect(m.salvar).toHaveBeenCalledWith("tk", enviado);
    responder(enviado);
    await waitFor(() => expect(telefone).toBeEnabled());
    expect(telefone).toHaveValue("(11) 97777-6666");
    expect(salvar).toBeDisabled();
  });
});
