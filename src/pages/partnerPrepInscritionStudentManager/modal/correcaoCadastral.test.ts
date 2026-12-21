import { describe, expect, it } from "vitest";
import { XLSXStudentCourseFull } from "@/types/partnerPrepCourse/studentCourseFull";
import { Roles } from "@/enums/roles/roles";
import { SEM_MASCARA, Mascaras } from "@/hooks/useDadosSensiveis";
import { StudentsDtoOutput } from "@/types/partnerPrepCourse/StudentsEnrolled";
import { mascararCpf } from "@/utils/mascaras";
import {
  linhaCorrigida,
  montarCorrecao,
  podeCorrigir,
  nomeDaLinha,
  precisaCriarResponsavel,
  valoresIniciais,
} from "./correcaoCadastral";

const anosAtras = (anos: number) => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - anos);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};
const isoUtc = (d: Date) =>
  new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())).toISOString();

const estudante = (over: Partial<Record<string, unknown>> = {}) =>
  ({
    id: "s1",
    nome: "Ana",
    sobrenome: "Souza",
    nome_social: "",
    usar_nome_social: false,
    cpf: "***.***.789-09",
    data_nascimento: isoUtc(anosAtras(30)),
    nome_guardiao_legal: "",
    cpf_guardiao_legal: "",
    socioeconomic: [],
    ...over,
  }) as unknown as XLSXStudentCourseFull;

describe("correção cadastral (068/05)", () => {
  it("CPF mascarado começa vazio; nada mudou → nadaMudou", () => {
    const s = estudante();
    const v = valoresIniciais(s);
    expect(v.cpf).toBe("");
    expect(montarCorrecao(s, v).nadaMudou).toBe(true);
  });

  it("envia só o que mudou", () => {
    const s = estudante();
    const r = montarCorrecao(s, {
      ...valoresIniciais(s),
      sobrenome: "Souza Lima ",
    });
    expect(r.correcao).toEqual({ lastName: "Souza Lima" });
    expect(r.mudouCpf).toBe(false);
  });

  it("CPF novo válido marca mudouCpf; inválido vira erro", () => {
    const s = estudante();
    const v = valoresIniciais(s);
    expect(montarCorrecao(s, { ...v, cpf: "529.982.247-25" })).toMatchObject({
      correcao: { cpf: "529.982.247-25" },
      mudouCpf: true,
    });
    expect(montarCorrecao(s, { ...v, cpf: "111.111.111-11" }).erros.cpf).toBe(
      "CPF inválido",
    );
  });

  it("CPF visível (admin) igual ao atual não conta como mudança", () => {
    const s = estudante({ cpf: "529.982.247-25" });
    const v = valoresIniciais(s);
    expect(v.cpf).toBe("529.982.247-25");
    expect(montarCorrecao(s, { ...v, cpf: "52998224725" }).nadaMudou).toBe(
      true,
    );
  });

  it("usar nome social exige o nome social", () => {
    const s = estudante();
    const r = montarCorrecao(s, {
      ...valoresIniciais(s),
      usarNomeSocial: true,
    });
    expect(r.erros.nomeSocial).toBeTruthy();
  });

  it("nome e sobrenome não ficam vazios", () => {
    const s = estudante();
    const r = montarCorrecao(s, { ...valoresIniciais(s), nome: "   " });
    expect(r.erros.nome).toBeTruthy();
  });

  it("data que torna menor sem responsável: exige os 4 campos", () => {
    const s = estudante();
    const v = { ...valoresIniciais(s), nascimento: anosAtras(16) };
    expect(precisaCriarResponsavel(s, v)).toBe(true);
    const sem = montarCorrecao(s, v);
    expect(Object.keys(sem.erros).sort()).toEqual([
      "responsavel.cpf",
      "responsavel.nome",
      "responsavel.parentesco",
      "responsavel.telefone",
    ]);
    const com = montarCorrecao(s, {
      ...v,
      responsavel: {
        nome: "Mãe",
        cpf: "529.982.247-25",
        telefone: "16999990000",
        parentesco: "Mãe",
      },
    });
    expect(com.erros).toEqual({});
    expect(com.correcao.legalGuardian).toEqual({
      fullName: "Mãe",
      cpf: "529.982.247-25",
      phone: "16999990000",
      family_relationship: "Mãe",
    });
  });

  it("quem já tem responsável não precisa de outro; já era menor também não", () => {
    const comResp = estudante({ nome_guardiao_legal: "Pai" });
    expect(
      precisaCriarResponsavel(comResp, {
        ...valoresIniciais(comResp),
        nascimento: anosAtras(16),
      }),
    ).toBe(false);
    const jaMenor = estudante({ data_nascimento: isoUtc(anosAtras(15)) });
    expect(
      precisaCriarResponsavel(jaMenor, {
        ...valoresIniciais(jaMenor),
        nascimento: anosAtras(16),
      }),
    ).toBe(false);
  });

  it("nascimento no futuro é erro", () => {
    const s = estudante();
    const amanha = new Date(Date.now() + 86_400_000);
    expect(
      montarCorrecao(s, { ...valoresIniciais(s), nascimento: amanha }).erros
        .nascimento,
    ).toBeTruthy();
  });

  it("nome da linha segue a regra única do nome social", () => {
    expect(nomeDaLinha(estudante())).toBe("Ana Souza");
    expect(
      nomeDaLinha(
        estudante({ usar_nome_social: true, nome_social: "Bia Maria" }),
      ),
    ).toBe("Bia Souza");
    expect(
      nomeDaLinha(estudante({ usar_nome_social: true, nome_social: "" })),
    ).toBe("Ana Souza");
  });

  it("com 'ocultar dados sensíveis', o CPF completo também começa vazio", () => {
    const s = estudante({ cpf: "529.982.247-25" });
    const oculto = { ...SEM_MASCARA, cpf: mascararCpf } as Mascaras;
    expect(valoresIniciais(s, oculto).cpf).toBe("");
    expect(valoresIniciais(s).cpf).toBe("529.982.247-25");
  });

  it("CPF mascarado redigitado igual (mesmos dígitos visíveis) não conta como mudança", () => {
    const s = estudante({ cpf: "***.***.247-25" });
    const v = valoresIniciais(s);
    const igual = montarCorrecao(s, { ...v, cpf: "529.982.247-25" });
    expect(igual.nadaMudou).toBe(true);
    expect(igual.mudouCpf).toBe(false);
    const outro = montarCorrecao(s, { ...v, cpf: "111.444.777-35" });
    expect(outro.mudouCpf).toBe(true);
  });

  it("a linha da tabela recebe nome, nascimento e CPF da correção", () => {
    const linha = {
      id: "s1",
      name: "Ana Sousa",
      cpf: "***.***.111-22",
      birthday: new Date("2000-01-01"),
    } as unknown as StudentsDtoOutput;
    const novo = linhaCorrigida(
      linha,
      estudante({
        sobrenome: "Lima",
        cpf: "***.***.247-25",
        data_nascimento: "1999-04-12T12:00:00.000Z",
      }),
    );
    expect(novo).toMatchObject({
      id: "s1",
      name: "Ana Lima",
      cpf: "***.***.247-25",
      birthday: "1999-04-12T12:00:00.000Z",
    });
  });

  it("só Gerenciar Estudantes vê o lápis", () => {
    expect(podeCorrigir({ [Roles.gerenciarEstudantes]: true })).toBe(true);
    expect(podeCorrigir({ [Roles.visualizarEstudantes]: true })).toBe(false);
    expect(podeCorrigir({})).toBe(false);
  });
});
