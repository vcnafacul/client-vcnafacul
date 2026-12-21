import { ShadcnTable } from "@/components/atoms/shadcnTable";
import { formatarResposta } from "@/pages/partnerPrepInscription/respostaFormatada";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field as Campo } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/lib/toast";
import { corrigirDadosCadastrais } from "@/services/prepCourse/student/corrigirDadosCadastrais";
import { Pencil } from "lucide-react";
import { useState } from "react";
import { CamposDaCorrecao } from "./camposDaCorrecao";
import {
  JUSTIFICATIVA_MINIMA,
  montarCorrecao,
  valoresIniciais,
  ValoresDaCorrecao,
} from "./correcaoCadastral";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Mascaras, SEM_MASCARA } from "@/hooks/useDadosSensiveis";
import { useFileDownload } from "@/hooks/useFileDownload";
import { getDocuments } from "@/services/prepCourse/student/getDocuments";
import { getProfilePhoto } from "@/services/prepCourse/student/getProfilePhoto";
import { useAuthStore } from "@/store/auth";
import { XLSXStudentCourseFull } from "@/types/partnerPrepCourse/studentCourseFull";
import { format } from "date-fns";

interface Props {
  handleClose: () => void;
  student: XLSXStudentCourseFull;
  disableDocuments?: boolean;
  disableLogs?: boolean;
  /** Sem máscara por padrão: o estudante vendo os próprios dados. */
  mascarar?: Mascaras;
  /**
   * Correção cadastral pelo cursinho (tickets/068 05): com `podeEditar`, o
   * lápis libera os campos. Fora da tela de Estudantes, o modal só mostra.
   */
  edicao?: {
    podeEditar: boolean;
    onSalvo: (atualizado: XLSXStudentCourseFull) => void;
  };
}

/** Rótulo de cada campo das alterações cadastrais (aba Logs). */
const ROTULO_DO_CAMPO: Record<string, string> = {
  firstName: "Nome",
  lastName: "Sobrenome",
  birthday: "Data de nascimento",
  socialName: "Nome social",
  useSocialName: "Usa nome social",
  cpf: "CPF",
  "legalGuardian.fullName": "Nome do responsável",
  "legalGuardian.cpf": "CPF do responsável",
};

function valorDoCampo(
  campo: string,
  valor: unknown,
  mascarar: Mascaras,
): string {
  if (valor === null || valor === undefined || valor === "") return "—";
  // CPF segue o "ocultar dados sensíveis" da tela, como na aba Detalhes
  if (campo === "cpf" || campo === "legalGuardian.cpf")
    return mascarar.cpf(String(valor));
  if (campo === "useSocialName") return valor ? "Sim" : "Não";
  if (campo === "birthday") {
    const [a, m, d] = String(valor).slice(0, 10).split("-");
    return `${d}/${m}/${a}`;
  }
  return String(valor);
}

export function Details({
  student: studentDaTela,
  handleClose,
  disableDocuments = false,
  disableLogs = false,
  mascarar = SEM_MASCARA,
  edicao,
}: Props) {
  const {
    data: { token },
  } = useAuthStore();

  // Depois de salvar, o modal mostra o que a api devolveu.
  const [student, setStudent] = useState(studentDaTela);
  const [editando, setEditando] = useState(false);
  const [valores, setValores] = useState<ValoresDaCorrecao>(() =>
    valoresIniciais(studentDaTela, mascarar),
  );
  const [erros, setErros] = useState<Partial<Record<string, string>>>({});
  const [nadaMudou, setNadaMudou] = useState(false);
  const [pedindoJustificativa, setPedindoJustificativa] = useState(false);
  const [justificativa, setJustificativa] = useState("");
  const [erroJustificativa, setErroJustificativa] = useState<string>();
  const [salvando, setSalvando] = useState(false);
  const resultado = montarCorrecao(student, valores);

  const comecarEdicao = () => {
    setValores(valoresIniciais(student, mascarar));
    setErros({});
    setNadaMudou(false);
    setJustificativa("");
    setEditando(true);
  };

  const pedirJustificativa = () => {
    setErros(resultado.erros);
    setNadaMudou(resultado.nadaMudou);
    if (Object.keys(resultado.erros).length || resultado.nadaMudou) return;
    setErroJustificativa(undefined);
    setPedindoJustificativa(true);
  };

  const salvar = async () => {
    if (justificativa.trim().length < JUSTIFICATIVA_MINIMA) {
      setErroJustificativa(
        `Escreva pelo menos ${JUSTIFICATIVA_MINIMA} caracteres`,
      );
      return;
    }
    setSalvando(true);
    try {
      const atualizado = await corrigirDadosCadastrais(
        student.id,
        { ...resultado.correcao, justificativa: justificativa.trim() },
        token,
      );
      setStudent(atualizado);
      setPedindoJustificativa(false);
      setEditando(false);
      edicao?.onSalvo(atualizado);
      toast.success("Dados cadastrais corrigidos");
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setSalvando(false);
    }
  };

  const { downloadFile, isDownloading } = useFileDownload({
    showToast: true,
  });

  const personalInfo = [
    {
      label: "Cadastrado em",
      value: format(student.cadastrado_em, "dd/MM/yyyy"),
    },
    { label: "Email", value: mascarar.email(student.email) },
    { label: "Nome Completo", value: `${student.nome} ${student.sobrenome}` },
    { label: "Nome Social", value: student.nome_social },
    { label: "Gênero", value: student.genero },
    { label: "CPF", value: mascarar.cpf(student.cpf) },
    {
      label: "Data de nascimento",
      value: format(student.data_nascimento, "dd/MM/yyyy"),
    },
    {
      label: "Telefone de emergência",
      value: mascarar.telefone(student.telefone_emergencia),
    },
    { label: "WhatsApp", value: mascarar.telefone(student.whatsapp) },
  ];

  const addressInfo = [
    { label: "CEP", value: student.CEP },
    { label: "Rua", value: student.rua },
    { label: "Numero", value: student.numero?.toString() },
    { label: "Complemento", value: student.complemento },
    { label: "Bairro", value: student.bairro },
    { label: "Cidade", value: student.cidade },
    { label: "Estado", value: student.estado },
  ];

  const guardianInfo = [
    { label: "Nome", value: student.nome_guardiao_legal },
    {
      label: "Telefone",
      value: mascarar.telefone(student.telefone_guardiao_legal),
    },
    { label: "RG", value: mascarar.rg(student.rg_guardiao_legal) },
    { label: "UF", value: student.uf_guardiao_legal },
    { label: "CPF", value: mascarar.cpf(student.cpf_guardiao_legal) },
    { label: "Parentesco", value: student.parentesco_guardiao_legal },
  ];

  const handleDownloadDocument = async (key: string) => {
    await downloadFile({
      fetchFunction: () => getDocuments(key, token),
      fileKey: key,
    });
  };

  const handleDownloadPhoto = async (key: string) => {
    await downloadFile({
      fetchFunction: () => getProfilePhoto(key, token),
      fileKey: key,
      customFileName: `foto-carteirinha-${key}`,
    });
  };

  const cellDocuments = () => {
    const documents =
      student.documents?.map((doc) => [
        doc.name,
        format(doc.createdAt, "dd/MM/yyyy HH:mm"),
        format(doc.expiredAt, "dd/MM/yyyy HH:mm"),
        <button
          onClick={() => handleDownloadDocument(doc.key)}
          disabled={isDownloading}
          className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 active:bg-primary/80 disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed transition-colors text-body font-medium"
        >
          {isDownloading ? "Baixando..." : "Download"}
        </button>,
      ]) || [];
    const photo = !student.photo
      ? []
      : [
          `Foto Carteirinha ${student.photo}`,
          "",
          "",
          <button
            onClick={() => handleDownloadPhoto(student.photo)}
            disabled={isDownloading}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 active:bg-primary/80 disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed transition-colors text-body font-medium"
          >
            {isDownloading ? "Baixando..." : "Download"}
          </button>,
        ];
    return [...documents, photo];
  };

  return (
    <Dialog open onOpenChange={(aberto) => !aberto && handleClose()}>
      <DialogContent size="full" aria-describedby={undefined}>
        <DialogHeader className="flex-row items-center gap-2 space-y-0">
          <DialogTitle>
            {editando ? "Corrigir dados cadastrais" : "Detalhes do estudante"}
          </DialogTitle>
          {edicao?.podeEditar && !editando && (
            <Button
              size="icon"
              variant="ghost"
              aria-label="Corrigir dados cadastrais"
              onClick={comecarEdicao}
            >
              <Pencil />
            </Button>
          )}
        </DialogHeader>
        {editando ? (
          <>
            {nadaMudou && (
              <Alert variant="warning" title="Nenhuma alteração">
                Mude ao menos um campo para salvar.
              </Alert>
            )}
            <CamposDaCorrecao
              mascarar={mascarar}
              student={student}
              valores={valores}
              onChange={setValores}
              erros={erros}
            />
          </>
        ) : (
          <Tabs defaultValue="details">
            <TabsList className="w-full overflow-x-auto">
              <TabsTrigger value="details">Detalhes</TabsTrigger>
              <TabsTrigger value="form">Formulário</TabsTrigger>
              {!disableDocuments && (
                <TabsTrigger value="documents">Documentos</TabsTrigger>
              )}
              {!disableLogs && <TabsTrigger value="logs">Logs</TabsTrigger>}
            </TabsList>
            <TabsContent value="details" className="flex flex-col gap-4">
              <Section title="Informações pessoais" fields={personalInfo} />
              <Section title="Endereço" fields={addressInfo} />
              <Section title="Guardião Legal" fields={guardianInfo} />
            </TabsContent>
            <TabsContent value="form" className="flex flex-col gap-4">
              {student.socioeconomic.map((question) => (
                <Field
                  key={question.question}
                  label={question.question}
                  value={formatarResposta(question.answer, question.format)}
                />
              ))}
            </TabsContent>
            {!disableDocuments && (
              <TabsContent value="documents">
                <ShadcnTable
                  headers={["File", "Enviado em", "Expiração", "Ação"]}
                  cells={cellDocuments()}
                />
              </TabsContent>
            )}
            {!disableLogs && (
              <TabsContent value="logs">
                <ShadcnTable
                  headers={["Data", "Status", "Descrição"]}
                  cells={
                    [...(student.logs ?? [])]
                      .sort(
                        (a, b) =>
                          new Date(b.createdAt).getTime() -
                          new Date(a.createdAt).getTime(),
                      )
                      ?.map((log) => [
                        format(log.createdAt, "dd/MM/yyyy HH:mm:ss"),
                        log.applicationStatus,
                        log.description,
                      ]) || []
                  }
                />
                {!!student.alteracoes_cadastrais?.length && (
                  <section className="mt-6 flex flex-col gap-3">
                    <h3 className="text-h3 text-foreground">
                      Alterações cadastrais
                    </h3>
                    {/* Lista, e não tabela: "antes → depois" não cabe em colunas no celular */}
                    <ul className="flex flex-col gap-3">
                      {student.alteracoes_cadastrais.map((a) => (
                        <li
                          key={a.data}
                          className="flex flex-col gap-2 rounded-md border border-border p-3"
                        >
                          <p className="text-body-sm text-muted-foreground">
                            {format(a.data, "dd/MM/yyyy HH:mm")} ·{" "}
                            {a.por ?? "—"}
                          </p>
                          <dl className="flex flex-col gap-1">
                            {Object.entries(a.campos).map(([campo, v]) => (
                              <div key={campo} className="text-body">
                                <dt className="inline font-semibold text-foreground">
                                  {ROTULO_DO_CAMPO[campo] ?? campo}:{" "}
                                </dt>
                                <dd className="inline break-words text-foreground">
                                  {valorDoCampo(campo, v.antes, mascarar)} →{" "}
                                  {valorDoCampo(campo, v.depois, mascarar)}
                                </dd>
                              </div>
                            ))}
                          </dl>
                          <p className="text-body-sm text-muted-foreground">
                            {a.justificativa}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </TabsContent>
            )}
          </Tabs>
        )}
        {editando && (
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditando(false)}>
              Cancelar
            </Button>
            <Button onClick={pedirJustificativa}>Salvar</Button>
          </DialogFooter>
        )}
      </DialogContent>

      <Dialog
        open={pedindoJustificativa}
        onOpenChange={(aberto) => !aberto && setPedindoJustificativa(false)}
      >
        <DialogContent size="sm" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>Por que corrigir?</DialogTitle>
          </DialogHeader>
          {resultado.mudouCpf && (
            <Alert variant="warning" title="O CPF vai mudar">
              As declarações de matrícula já emitidas deixam de ser confirmadas
              pelo QR code. Emita a declaração de novo.
            </Alert>
          )}
          <Campo
            label="Justificativa"
            required
            error={erroJustificativa}
            hint="O estudante recebe esta justificativa."
          >
            <Textarea
              value={justificativa}
              onChange={(e) => setJustificativa(e.target.value)}
              rows={4}
            />
          </Campo>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setPedindoJustificativa(false)}
            >
              Voltar
            </Button>
            <Button loading={salvando} onClick={salvar}>
              Salvar correção
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
}

function Section({
  title,
  fields,
}: {
  title: string;
  fields: { label: string; value: string }[];
}) {
  return (
    <div className="mb-4">
      <h2 className="text-h1 text-foreground mb-6 text-start px-4">{title}</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {fields.map((field) => (
          <Field key={field.label} label={field.label} value={field.value} />
        ))}
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 px-4">
      <span className="text-caption font-bold text-foreground">{label}</span>
      <div
        className={`text-body font-medium text-foreground bg-muted rounded-sm px-3 py-2 ${
          value ? "" : "text-muted-foreground italic"
        }`}
      >
        {value || "Informação não disponível"}
      </div>
    </div>
  );
}
