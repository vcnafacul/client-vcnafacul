import { motivoDoErro } from "./motivoDoErro";
import { TableColumn } from "@/components/organisms/expandableTable";
import { useModals } from "@/hooks/useModal";
import { useToastAsync } from "@/hooks/useToastAsync";
import { getGlobalSections } from "@/services/adminForm/getGlobalSections";
import { deleteSection } from "@/services/partnerPrepForm/deleteSection";
import { duplicateSection } from "@/services/partnerPrepForm/duplicateSection";
import { getSection } from "@/services/partnerPrepForm/getSections";
import { reorderQuestions } from "@/services/partnerPrepForm/reorderQuestions";
import { setSectionActive } from "@/services/partnerPrepForm/setSectionActive";
 import { useAuthStore } from "@/store/auth";
import {
  AnswerType,
  NumberFormat,
  QuestionForm,
} from "@/types/partnerPrepForm/questionForm";
import { rotuloDoTipoNumero } from "./formatoDoNumero";
import { SectionForm } from "@/types/partnerPrepForm/sectionForm";
import { secoesVisiveis } from "./secoesVisiveis";
import { questoesDeReferencia } from "./questoesDeReferencia";
import {
  AppBar,
  Box,
  Button,
  Chip,
  Paper,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Toolbar,
  Tooltip,
  Typography,
} from "@mui/material";
import Grid from "@mui/material/Grid2";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { useAcimaDeSm } from "@/components/dashV2/useAcimaDeSm";
import { ExpandableSection } from "./components/expandableSection";
import { SecoesMobile } from "./components/SecoesMobile";
import { ModalConfirmDuplicateSection } from "./modals/modalConfirmDuplicateSection";
import { ModalCreateQuestion } from "./modals/modalCreateQuestion";
import { ModalCreateSection } from "./modals/modalCreateSection";
import { ModalUpdateSection } from "./modals/modalUpdateSection";

type AggregatedSection = {
  section: string;
  questions: number;
};

// Componente para badge de status
export const StatusBadge = ({ active }: { active: boolean }) => (
  <Chip
    label={active ? "Ativo" : "Inativo"}
    color={active ? "success" : "default"}
    size="small"
    variant={active ? "filled" : "outlined"}
    sx={{
      fontWeight: 500,
      fontSize: "0.75rem",
    }}
  />
);

// Componente para badge de tipo de resposta
export const AnswerTypeBadge = ({
  answerType,
  format,
}: {
  answerType: AnswerType;
  /** Formato da pergunta de número (065-04b): muda o texto do tipo. */
  format?: NumberFormat;
}) => {
  const getColor = (type: AnswerType) => {
    switch (type) {
      case AnswerType.Text:
        return "primary";
      case AnswerType.Number:
        return "secondary";
      case AnswerType.Boolean:
        return "warning";
      case AnswerType.Options:
        return "info";
      default:
        return "default";
    }
  };

  const getLabel = (type: AnswerType) => {
    switch (type) {
      case AnswerType.Text:
        return "Texto";
      case AnswerType.Number:
        return rotuloDoTipoNumero(format);
      case AnswerType.Boolean:
        return "Sim/Não";
      case AnswerType.Options:
        return "Opções";
      default:
        return type;
    }
  };

  return (
    <Chip
      label={getLabel(answerType)}
      color={getColor(answerType)}
      size="small"
      variant="outlined"
      sx={{
        fontWeight: 500,
        fontSize: "0.75rem",
      }}
    />
  );
};

// Componente para badge de coleção
export const CollectionBadge = ({ collection }: { collection: string }) => (
  <Chip
    label={collection === "single" ? "Única" : "Múltipla"}
    color={collection === "single" ? "success" : "info"}
    size="small"
    variant="outlined"
    sx={{
      fontWeight: 500,
      fontSize: "0.75rem",
    }}
  />
);

// Componente para texto truncado com tooltip
export const TruncatedText = ({
  text,
  maxLength = 50,
}: {
  text: string;
  maxLength?: number;
}) => {
  const truncated =
    text.length > maxLength ? `${text.slice(0, maxLength)}...` : text;

  if (text.length <= maxLength) {
    return <span>{text}</span>;
  }

  return (
    <Tooltip title={text} arrow placement="top">
      <span style={{ cursor: "help", textDecoration: "underline dotted" }}>
        {truncated}
      </span>
    </Tooltip>
  );
};

export default function PartnerPrepForm() {
  const {
    data: { token },
  } = useAuthStore();

  const executeAsync = useToastAsync();

  const [entities, setEntities] = useState<SectionForm[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  // Abaixo de 768px (o `sm` do projeto) a tabela vira cards.
  const acimaDeSm = useAcimaDeSm();
  const [sectionSelected, setSectionSelected] = useState<SectionForm | null>(
    null
  );

  const modals = useModals([
    "modalCreateQuestion",
    "modalCreateSection",
    "modalUpdateSection",
    "modalConfirmDuplicate",
  ]);

  // ✅ OTIMIZAÇÃO: Memoizar allQuestions para evitar flatMap dentro do loop
  // Antes: executado N vezes (uma por cada entity)
  // Depois: executado apenas 1 vez quando entities mudar
  const allQuestions = useMemo(() => {
    return entities.flatMap((section) => section.questions);
  }, [entities]);

  // ✅ OTIMIZAÇÃO: Memoizar handler para manter referência estável
  const handleSetSection = useCallback((section: SectionForm) => {
    setEntities((prev) =>
      prev.map((e) => (e._id === section._id ? section : e))
    );
  }, []);

  const columns: TableColumn<AggregatedSection>[] = [
    { key: "section", label: "Seção" },
    { key: "questions", label: "Total", align: "right" },
    { key: "active", label: "Ativas", align: "right" },
    { key: "createdAt", label: "Criado em", align: "right" },
    { key: "updatedAt", label: "Atualizado em", align: "right" },
    { key: "action", label: "Ações", align: "center" },
  ];

  const handleGetSections = async () => {
    setLoading(true);
    try {
      const [globalRes, partnerRes] = await Promise.allSettled([
        getGlobalSections(token),
        getSection(token),
      ]);

      // Do cursinho, inclusive inativas; globais, só ativas (card 17).
      const globais =
        globalRes.status === "fulfilled" ? globalRes.value.data : [];
      const doCursinho =
        partnerRes.status === "fulfilled" ? partnerRes.value.data : [];

      if (globalRes.status === "rejected") {
        toast.warning("Não foi possível carregar seções globais");
      }
      if (partnerRes.status === "rejected") {
        toast.error("Erro ao carregar seções do parceiro");
      }

      setEntities(secoesVisiveis(globais, doCursinho));
    } catch {
      toast.error("Erro ao buscar seções");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    handleGetSections();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // Componente de loading skeleton
  const LoadingSkeleton = () => (
    <Box sx={{ p: 2 }}>
      {[...Array(3)].map((_, index) => (
        <Box key={index} sx={{ mb: 2 }}>
          <Skeleton
            variant="rectangular"
            height={60}
            sx={{ borderRadius: 2 }}
          />
        </Box>
      ))}
    </Box>
  );

  // Componente de estado vazio
  const EmptyState = () => (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        py: 8,
        px: 4,
        textAlign: "center",
      }}
    >
      <Typography variant="h6" color="text.secondary" gutterBottom>
        Nenhuma seção encontrada
      </Typography>
      <Typography variant="body2" color="text.secondary">
        Comece criando sua primeira seção de formulário
      </Typography>
    </Box>
  );

  const CreateQuestion = () => {
    // ✅ OTIMIZAÇÃO: Usa allQuestions memoizado em vez de calcular aqui
    return modals.modalCreateQuestion.isOpen ? (
      <ModalCreateQuestion
        isOpen={modals.modalCreateQuestion.isOpen}
        handleClose={() => modals.modalCreateQuestion.close()}
        sectionId={sectionSelected!._id}
        availableQuestions={questoesDeReferencia(
          entities,
          sectionSelected!._id
        )}
        onSuccess={(question: QuestionForm) => {
          // eu preciso colocar a questão na seção correta
          const newEntities = entities.map((section) => {
            if (section._id === sectionSelected!._id) {
              return {
                ...section,
                questions: [...section.questions, question],
              };
            }
            return section;
          });
          setEntities(newEntities);
          modals.modalCreateQuestion.close();
        }}
      />
    ) : null;
  };

  const handleAddQuestion = (sectionId: string) => {
    const section = entities.find((e) => e._id === sectionId);
    if (!section || section.isGlobal) return;
    setSectionSelected(section);
    modals.modalCreateQuestion.open();
  };

  const handleCreateSection = () => {
    modals.modalCreateSection.open();
  };

  const handleDeleteSection = async (sectionId: string) => {
    const section = entities.find((e) => e._id === sectionId);
    if (section?.isGlobal) return;
    await executeAsync({
      action: () => deleteSection(token, sectionId),
      loadingMessage: "Excluindo seção...",
      successMessage: "Seção excluída com sucesso!",
      errorMessage: (e: unknown) => motivoDoErro(e, "Erro ao excluir seção"),
      onSuccess: () => {
        setEntities((prev) => prev.filter((e) => e._id !== sectionId));
      },
    });
  };

  const handleToggleSection = async (sectionId: string) => {
    const section = entities.find((e) => e._id === sectionId);
    if (!section || section.isGlobal) return;

    const newActiveState = !section.active;
    const action = newActiveState ? "ativando" : "desativando";
    const successMessage = newActiveState ? "ativada" : "desativada";

    await executeAsync({
      action: () => setSectionActive(token, sectionId),
      loadingMessage: `${
        action.charAt(0).toUpperCase() + action.slice(1)
      } seção...`,
      successMessage: `Seção ${successMessage} com sucesso`,
      errorMessage: (e: unknown) => motivoDoErro(e, `Erro ao ${action} seção`),
      onSuccess: () => {
        setEntities((prev) =>
          prev.map((e) =>
            e._id === sectionId ? { ...e, active: newActiveState } : e
          )
        );
      },
    });
  };

  const handleReorderQuestions = async (
    sectionId: string,
    reorderedQuestions: QuestionForm[]
  ) => {
    const section = entities.find((e) => e._id === sectionId);
    if (section?.isGlobal) return;
    // Atualização otimista - atualiza UI primeiro
    setEntities((prev) =>
      prev.map((section) =>
        section._id === sectionId
          ? { ...section, questions: reorderedQuestions }
          : section
      )
    );

    // Chama API em background
    const questionIds = reorderedQuestions.map((q) => q._id);

    await executeAsync({
      action: () => reorderQuestions(token, sectionId, questionIds),
      loadingMessage: "Reordenando questões...",
      successMessage: "Questões reordenadas com sucesso!",
      errorMessage: (e: unknown) =>
        motivoDoErro(e, "Erro ao reordenar questões"),
      onError: () => {
        const originalSection = entities.find((e) => e._id === sectionId);
        if (originalSection) {
          setEntities((prev) =>
            prev.map((section) =>
              section._id === sectionId ? originalSection : section
            )
          );
        }
      },
    });
  };

  const handleOpenDuplicateModal = (sectionId: string) => {
    const section = entities.find((e) => e._id === sectionId);
    if (section && !section.isGlobal) {
      setSectionSelected(section);
      modals.modalConfirmDuplicate.open();
    }
  };

  const handleConfirmDuplicate = async () => {
    if (!sectionSelected) return;

    await executeAsync({
      action: () => duplicateSection(sectionSelected._id, token),
      loadingMessage: "Duplicando seção...",
      // A cópia nasce desativada de propósito (card 18): com o card 17 ela
      // aparece na tela, e o aviso diz o que fazer.
      successMessage:
        "Seção duplicada! A cópia foi criada desativada. Revise e ative.",
      errorMessage: (e: unknown) => motivoDoErro(e, "Erro ao duplicar seção"),
      onSuccess: () => {
        modals.modalConfirmDuplicate.close();
        // Recarregar todas as seções
        setLoading(true);
        handleGetSections();
      },
    });
  };

  const CreateSection = () => {
    return modals.modalCreateSection.isOpen ? (
      <ModalCreateSection
        isOpen={modals.modalCreateSection.isOpen}
        handleClose={() => modals.modalCreateSection.close()}
        onSuccess={(section: SectionForm) => {
          setEntities((prev) => [...prev, section]);
          modals.modalCreateSection.close();
        }}
      />
    ) : null;
  };

  const UpdateSection = () => {
    return modals.modalUpdateSection.isOpen ? (
      <ModalUpdateSection
        isOpen={modals.modalUpdateSection.isOpen}
        handleClose={() => modals.modalUpdateSection.close()}
        section={sectionSelected!}
        onSuccess={(section: SectionForm) => {
          setEntities((prev) =>
            prev.map((e) => (e._id === section._id ? section : e))
          );
        }}
      />
    ) : null;
  };

  const DuplicateSection = () => {
    return modals.modalConfirmDuplicate.isOpen ? (
      <ModalConfirmDuplicateSection
        isOpen={modals.modalConfirmDuplicate.isOpen}
        handleClose={() => modals.modalConfirmDuplicate.close()}
        handleConfirm={handleConfirmDuplicate}
        sectionName={sectionSelected!.name}
      />
    ) : null;
  };

  if (loading) {
    return (
      <>
        <AppBar position="static" color="transparent" elevation={0}>
          <Toolbar sx={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 1 }}>
            <Typography variant="h4" fontWeight="bold" className="text-marine">
              Formulários de Preparação
            </Typography>
          </Toolbar>
        </AppBar>
        <Box p={0}>
          <Typography
            variant="h6"
            gutterBottom
            component="div"
            className="pl-5"
          >
            Seções
          </Typography>
          {LoadingSkeleton()}
        </Box>
      </>
    );
  }

  if (entities.length === 0) {
    return (
      <>
        <AppBar position="static" color="transparent" elevation={0}>
          <Toolbar sx={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 1 }}>
            <Typography variant="h4" fontWeight="bold" className="text-marine">
              Formulários de Preparação
            </Typography>
          </Toolbar>
        </AppBar>
        <div className="flex justify-end items-center w-full px-4">
          {/* criar um header para por um botão de criação de seção */}
          <Box p={0} sx={{ width: { xs: "100%", sm: "auto" } }}>
            <Button
              variant="contained"
              color="primary"
              fullWidth={!acimaDeSm}
              onClick={() => modals.modalCreateSection.open()}
            >
              Criar Seção
            </Button>
          </Box>
        </div>
        <br />
        <Box p={0}>
          <Typography
            variant="h6"
            gutterBottom
            component="div"
            className="pl-5"
          >
            Seções
          </Typography>
          {EmptyState()}
        </Box>
        {CreateSection()}
      </>
    );
  }

  return (
    <>
      {/* Header */}
      <AppBar position="static" color="transparent" elevation={0}>
        <Toolbar
          sx={{
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 1,
            py: { xs: 1, sm: 0 },
          }}
        >
          <Typography variant="h4" fontWeight="bold" className="text-marine">
            Formulários de Preparação
          </Typography>
          <Button
            variant="contained"
            color="primary"
            onClick={handleCreateSection}
            fullWidth={!acimaDeSm}
          >
            Nova Seção
          </Button>
        </Toolbar>
      </AppBar>

      <Box p={0}>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            columnGap: 2,
            mb: 2,
            px: 2,
          }}
        >
          <Typography variant="h6" gutterBottom component="div">
            Seções ({entities.length})
          </Typography>
          <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
            <Typography variant="body2" color="text.secondary">
              Total de questões:{" "}
              {entities.reduce(
                (acc, section) => acc + section.questions.length,
                0
              )}
            </Typography>
            <Typography variant="body2" color="success.main">
              • Ativas:{" "}
              {entities.reduce((acc, section) => {
                if (section.active) {
                  return acc + section.questions.filter((q) => q.active).length;
                }
                return acc;
              }, 0)}
            </Typography>
          </Box>
        </Box>

        {!acimaDeSm ? (
          <SecoesMobile
            secoes={entities}
            allQuestions={allQuestions}
            setSection={handleSetSection}
            handleAddQuestion={handleAddQuestion}
            handleEditSection={(id) => {
              const secao = entities.find((e) => e._id === id);
              if (!secao) return;
              setSectionSelected(secao);
              modals.modalUpdateSection.open();
            }}
            handleDeleteSection={handleDeleteSection}
            handleToggleSection={handleToggleSection}
            handleReorderQuestions={handleReorderQuestions}
            handleDuplicateSection={handleOpenDuplicateModal}
          />
        ) : (
          <Grid container spacing={2}>
            <Grid size={{ xs: 12 }}>
              <TableContainer
                component={Paper}
                elevation={2}
                sx={{ borderRadius: 2 }}
              >
                <Table>
                  <TableHead>
                    <TableRow sx={{ backgroundColor: "primary.50" }}>
                      <TableCell size="small" className="w-5" />
                      {columns.map((column) => (
                        <TableCell
                          size="small"
                          key={column.key as string}
                          align={column.align || "left"}
                          sx={{ fontWeight: "bold", color: "primary.main" }}
                        >
                          {column.label}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {entities.map((entity) => (
                      <ExpandableSection
                        key={entity._id}
                        section={entity}
                        // Só seções até esta podem ser referência (card 27).
                        allQuestions={questoesDeReferencia(entities, entity._id)}
                        setSection={handleSetSection} // ✅ Usa handler memoizado
                        handleAddQuestion={handleAddQuestion}
                        handleEditSection={() => {
                          setSectionSelected(entity);
                          modals.modalUpdateSection.open();
                        }}
                        handleDeleteSection={handleDeleteSection}
                        handleToggleSection={handleToggleSection}
                        handleReorderQuestions={handleReorderQuestions}
                        handleDuplicateSection={handleOpenDuplicateModal}
                      />
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Grid>
          </Grid>
        )}
      </Box>
      {CreateQuestion()}
      {CreateSection()}
      {UpdateSection()}
      {DuplicateSection()}
    </>
  );
}
