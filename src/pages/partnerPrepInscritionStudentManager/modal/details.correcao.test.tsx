import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { XLSXStudentCourseFull } from "@/types/partnerPrepCourse/studentCourseFull";

vi.mock("@/store/auth", () => ({
  useAuthStore: () => ({ data: { token: "tok" } }),
}));
const corrigir = vi.hoisted(() => vi.fn());
vi.mock("@/services/prepCourse/student/corrigirDadosCadastrais", () => ({
  corrigirDadosCadastrais: corrigir,
}));
vi.mock("@/lib/toast", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const { Details } = await import("./details");
const { mascararCpf } = await import("@/utils/mascaras");
const { SEM_MASCARA } = await import("@/hooks/useDadosSensiveis");

/*
  tickets/068 05: o modal de informações ganha, na tela de Estudantes, o lápis
  que libera a correção cadastral. O CPF chega mascarado pela api.
*/
const estudante = {
  id: "s1",
  cadastrado_em: "2026-01-10T12:00:00.000Z",
  email: "ana@x.com",
  cpf: "***.***.789-09",
  socioeconomic: [],
  nome: "Ana",
  sobrenome: "Souza",
  nome_social: "",
  usar_nome_social: false,
  data_nascimento: "1996-05-10T00:00:00.000Z",
  nome_guardiao_legal: "",
  cpf_guardiao_legal: "",
  logs: [
    {
      id: "l1",
      createdAt: "2026-02-01T12:00:00.000Z",
      applicationStatus: "Alteração Cadastral",
      description: "Pediu na secretaria",
    },
  ],
  alteracoes_cadastrais: [
    {
      data: "2026-02-01T12:00:00.000Z",
      por: "Carla Mendes",
      justificativa: "Pediu na secretaria",
      campos: { lastName: { antes: "Sousa", depois: "Souza" } },
    },
  ],
} as unknown as XLSXStudentCourseFull;

const abrir = (podeEditar: boolean | undefined, onSalvo = vi.fn()) =>
  render(
    <Details
      student={estudante}
      handleClose={() => {}}
      disableDocuments
      edicao={podeEditar === undefined ? undefined : { podeEditar, onSalvo }}
    />,
  );

const lapis = () =>
  screen.queryByRole("button", { name: "Corrigir dados cadastrais" });
const campo = (rotulo: string) =>
  screen.getByLabelText(rotulo, { exact: false }) as HTMLInputElement;

describe("Details — correção cadastral (068/05)", () => {
  beforeEach(() => corrigir.mockReset());

  it("sem Gerenciar Estudantes, e no processo seletivo, não há lápis", () => {
    const { unmount } = abrir(false);
    expect(lapis()).toBeNull();
    unmount();
    abrir(undefined);
    expect(lapis()).toBeNull();
  });

  it("com permissão: lápis libera os campos; sem mudança não pede justificativa", () => {
    abrir(true);
    fireEvent.click(lapis()!);
    expect(campo("Sobrenome").value).toBe("Souza");
    expect(campo("CPF").value).toBe(""); // mascarado: só envia se preencher
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(screen.getByText("Nenhuma alteração")).toBeTruthy();
    expect(screen.queryByText("Por que corrigir?")).toBeNull();
  });

  it("justificativa curta não envia; com justificativa envia só o que mudou", async () => {
    const onSalvo = vi.fn();
    corrigir.mockResolvedValue({ ...estudante, sobrenome: "Souza Lima" });
    abrir(true, onSalvo);
    fireEvent.click(lapis()!);
    fireEvent.change(campo("Sobrenome"), { target: { value: "Souza Lima" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    expect(screen.getByText("Por que corrigir?")).toBeTruthy();
    // sem aviso de CPF: o CPF não mudou
    expect(screen.queryByText("O CPF vai mudar")).toBeNull();
    const salvar = screen.getByRole("button", { name: "Salvar correção" });
    fireEvent.change(campo("Justificativa"), { target: { value: "curta" } });
    fireEvent.click(salvar);
    expect(corrigir).not.toHaveBeenCalled();

    fireEvent.change(campo("Justificativa"), {
      target: { value: "Estudante pediu na secretaria" },
    });
    fireEvent.click(salvar);
    await waitFor(() => expect(onSalvo).toHaveBeenCalled());
    expect(corrigir).toHaveBeenCalledWith(
      "s1",
      {
        lastName: "Souza Lima",
        justificativa: "Estudante pediu na secretaria",
      },
      "tok",
    );
    // volta ao modo leitura com o dado novo
    expect(lapis()).toBeTruthy();
    expect(screen.getByText("Ana Souza Lima")).toBeTruthy();
  });

  it("aviso de CPF só quando o CPF muda", () => {
    abrir(true);
    fireEvent.click(lapis()!);
    fireEvent.change(campo("CPF"), { target: { value: "529.982.247-25" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(screen.getByText("O CPF vai mudar")).toBeTruthy();
  });

  it("aba Logs mostra o log e as alterações (quem, campo, antes → depois)", () => {
    abrir(true);
    const aba = screen.getByRole("tab", { name: "Logs" });
    fireEvent.mouseDown(aba);
    fireEvent.click(aba);
    expect(screen.getAllByText("Pediu na secretaria").length).toBeGreaterThan(
      0,
    );
    expect(screen.getByText(/· Carla Mendes/)).toBeTruthy();
    expect(screen.getByText(/Sobrenome:/)).toBeTruthy();
    expect(screen.getByText(/Sousa →\s*Souza/)).toBeTruthy();
  });

  it("com 'ocultar dados sensíveis', o CPF das alterações aparece mascarado", () => {
    render(
      <Details
        student={
          {
            ...estudante,
            alteracoes_cadastrais: [
              {
                data: "2026-02-01T12:00:00.000Z",
                por: "Carla Mendes",
                justificativa: "CPF digitado errado",
                campos: {
                  cpf: { antes: "111.444.777-35", depois: "529.982.247-25" },
                },
              },
            ],
          } as unknown as XLSXStudentCourseFull
        }
        handleClose={() => {}}
        disableDocuments
        mascarar={{ ...SEM_MASCARA, cpf: mascararCpf }}
        edicao={{ podeEditar: true, onSalvo: vi.fn() }}
      />,
    );
    const aba = screen.getByRole("tab", { name: "Logs" });
    fireEvent.mouseDown(aba);
    fireEvent.click(aba);
    expect(screen.queryByText(/529\.982\.247-25/)).toBeNull();
    expect(screen.queryByText(/111\.444\.777-35/)).toBeNull();
  });
});
