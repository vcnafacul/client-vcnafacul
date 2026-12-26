import { propsDeBotao } from "@/utils/propsDeBotao";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { DialogTitle } from "@/components/ui/dialog";
import { useModals } from "@/hooks/useModal";
import { useToastAsync } from "@/hooks/useToastAsync";
import { changeActive } from "@/services/prepCourse/collaborator/change-active";
import { changeAgreement } from "@/services/prepCourse/prepCourse/changeAgreement";
import { changeLogo } from "@/services/prepCourse/prepCourse/changeLogo";
import { getAgreement } from "@/services/prepCourse/prepCourse/getAgreement";
import { useAuthStore } from "@/store/auth";
import { PartnerPrepCourse } from "@/types/partnerPrepCourse/partnerPrepCourse";
import { useRef, useState } from "react";
import {
  InviteRepresentativeDialog,
  type MudancaDoCursinho,
} from "../representative/InviteRepresentativeDialog";
import { RepresentativeInviteCard } from "../representative/RepresentativeInviteCard";
import { Cloud, Download, Pencil, X } from "lucide-react";
import { toast } from "@/lib/toast";

export interface ModalPrincipalProps {
  handleClose?: () => void;
  prepCourse: PartnerPrepCourse;
  /** O cursinho mudou aqui: a lista troca a linha (busca, ordenação, membros). */
  onChanged?: (prepCourse: PartnerPrepCourse) => void;
}

export const ModalPrepCoursePrincipal = ({
  prepCourse: inicial,
  onChanged,
}: ModalPrincipalProps) => {
  const [prepCourse, setPrepCourse] = useState(inicial);
  // ⚠️ As ações respondem depois de um await: sem o ref, a segunda resposta
  // regravaria o cursinho de antes da primeira.
  const atual = useRef(inicial);
  const mudar = (mudou: MudancaDoCursinho) => {
    const novo = {
      ...atual.current,
      ...(typeof mudou === "function" ? mudou(atual.current) : mudou),
    };
    atual.current = novo;
    setPrepCourse(novo);
    onChanged?.(novo);
  };
  const [editable, setEditable] = useState<boolean>(false);
  const [currentThumbnail, setCurrentThumbnail] = useState<string | null>(
    prepCourse.thumbnail
  );
  const [selectedAgreement, setSelectedAgreement] = useState<File | null>(null);
  const [agreementFileName, setAgreementFileName] = useState<string>(
    prepCourse.agreement || "flipper.contract (26.71kb)"
  );

  const fileInputRef = useRef<HTMLInputElement>(null);
  const agreementInputRef = useRef<HTMLInputElement>(null);

  const {
    data: { token },
  } = useAuthStore();

  const modals = useModals(["modalConvidar", "modalInativar"]);

  const executeAsync = useToastAsync();

  // Função para validar arquivo de imagem
  const validateImageFile = (file: File): boolean => {
    // Verificar se é uma imagem
    if (!file.type.startsWith("image/")) {
      toast.error("Por favor, selecione apenas arquivos de imagem.");
      return false;
    }

    // Verificar tamanho (2MB = 2 * 1024 * 1024 bytes)
    const maxSize = 2 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error("O arquivo deve ter no máximo 2MB.");
      return false;
    }

    return true;
  };

  // Função para lidar com upload de imagem
  const handleImageUpload = async (file: File) => {
    if (!validateImageFile(file)) {
      return;
    }

    await executeAsync({
      action: () => changeLogo(token, prepCourse.id, file),
      loadingMessage: "Fazendo upload da imagem...",
      successMessage: "Upload concluído!",
      errorMessage: "Erro ao fazer upload da imagem",
      onSuccess: (result) => {
        setCurrentThumbnail(result);
      },
    });
  };

  // Função para lidar com mudança de arquivo
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleImageUpload(file);
    }
    // Limpar o input para permitir selecionar o mesmo arquivo novamente
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Função para abrir seletor de arquivos
  const openFileSelector = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  // Função para validar arquivo de contrato
  const validateAgreementFile = (file: File): boolean => {
    // Verificar se é um PDF
    if (file.type !== "application/pdf") {
      toast.error("Por favor, selecione apenas arquivos PDF.");
      return false;
    }

    // Verificar tamanho (5MB = 5 * 1024 * 1024 bytes)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error("O arquivo deve ter no máximo 5MB.");
      return false;
    }

    return true;
  };

  // Função para lidar com seleção de arquivo de contrato
  const handleAgreementFileChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      if (validateAgreementFile(file)) {
        setSelectedAgreement(file);
        setAgreementFileName(
          `${file.name} (${(file.size / 1024).toFixed(1)}kb)`
        );
      }
    }
    // Limpar o input para permitir selecionar o mesmo arquivo novamente
    if (agreementInputRef.current) {
      agreementInputRef.current.value = "";
    }
  };

  // Função para abrir seletor de arquivos de contrato
  const openAgreementFileSelector = () => {
    if (agreementInputRef.current) {
      agreementInputRef.current.click();
    }
  };

  // Função para lidar com upload de contrato
  const handleAgreementUpload = async () => {
    if (!selectedAgreement) {
      toast.error("Por favor, selecione um arquivo de contrato primeiro.");
      return;
    }

    await executeAsync({
      action: () => changeAgreement(token, prepCourse.id, selectedAgreement),
      loadingMessage: "Fazendo upload do contrato...",
      successMessage: "Contrato atualizado com sucesso!",
      errorMessage: "Erro ao fazer upload do contrato",
      onSuccess: () => {
        // preciso atualizar o prepCourse com o novo contrato
        setSelectedAgreement(null);
        setAgreementFileName("flipper.contract (26.71kb)");
      },
    });
  };

  // Função para remover arquivo de contrato selecionado
  const removeSelectedAgreement = () => {
    setSelectedAgreement(null);
    setAgreementFileName("flipper.contract (26.71kb)");
  };

  // Função para fazer download do contrato
  const handleDownloadAgreement = async () => {
    if (!prepCourse.agreement) {
      toast.error("Nenhum contrato disponível para download.");
      return;
    }

    await executeAsync({
      action: () => getAgreement(token, prepCourse.id),
      loadingMessage: "Baixando contrato...",
      successMessage: "Contrato baixado com sucesso!",
      errorMessage: "Erro ao baixar o contrato",
      onSuccess: (blob) => {
        // Criar URL do blob e fazer download
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `contrato_${prepCourse.geo.name.replace(
          /\s+/g,
          "_"
        )}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      },
    });
  };

  /** tickets/077 04: inativado, ele deixa de ser representante. */
  const handleInativarRepresentante = async () => {
    const collaboratorId = prepCourse.representative?.collaboratorId;
    if (!collaboratorId) return;
    modals.modalInativar.close();
    await executeAsync({
      action: () => changeActive(token, collaboratorId, false),
      loadingMessage: "Inativando representante...",
      successMessage: "Representante inativado. O cursinho está sem representante.",
      errorMessage: (e: Error) => e.message,
      onSuccess: () => {
        mudar((c) => ({
          representative: null,
          // a contagem é só de ativos
          numberMembers: Math.max(0, c.numberMembers - 1),
        }));
        setEditable(false);
      },
    });
  };

  return (
    <div className="space-y-6 px-0.5">
      {/* Header com título e botões */}
      <div className="flex flex-wrap items-center justify-between gap-2 pr-10">
        <div>
          <DialogTitle asChild>
            <h2 className="pr-0 text-h1 font-bold text-foreground">
              Informações Básicas
            </h2>
          </DialogTitle>
          <div className="w-16 h-1 bg-primary mt-2"></div>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Editar informações"
            onClick={() => setEditable(!editable)}
          >
            <Pencil className="w-4 h-4 text-muted-foreground" />
          </Button>
        </div>
      </div>

      {/* Campos de formulário em duas colunas */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Coluna esquerda */}
        <div className="space-y-4">
          <Field label="Nome do Cursinho">
            <Input
              id="prepCourseName"
              type="text"
              value={prepCourse.geo.name}
              disabled
            />
          </Field>
          <Field label="Cidade">
            <Input
              id="city"
              type="text"
              value={prepCourse.geo.city}
              disabled
            />
          </Field>
          <Field label="Estado">
            <Input
              id="state"
              type="text"
              value={prepCourse.geo.state}
              disabled
            />
          </Field>
        </div>

        {/* Coluna direita */}
        <div className="space-y-4">
          <Field label="Coordenador">
            <Input
              id="coordinator"
              type="text"
              value={prepCourse.representative?.name ?? ""}
              placeholder="Sem coordenador"
              disabled
            />
          </Field>
          <Field label="Email do Coordenador">
            <Input
              id="coordinatorEmail"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={prepCourse.representative?.email ?? ""}
              disabled
            />
          </Field>
          <Field label="Telefone do Coordenador">
            <Input
              id="coordinatorPhone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={prepCourse.representative?.phone ?? ""}
              disabled
            />
          </Field>
          {prepCourse.representativeInvite && (
            <RepresentativeInviteCard
              prepCourseId={prepCourse.id}
              convite={prepCourse.representativeInvite}
              onChanged={(representativeInvite) =>
                mudar({ representativeInvite })
              }
            />
          )}
          {editable && (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => modals.modalConvidar.open()}
              >
                {prepCourse.representative
                  ? "Trocar representante"
                  : "Convidar representante"}
              </Button>
              {prepCourse.representative?.collaboratorId && (
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => modals.modalInativar.open()}
                >
                  Inativar representante
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Seção de Logo e Contrato */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Seção de Logo */}
        <div className="space-y-3 flex justify-between">
          <div className="space-y-2">
            <span className="block text-body font-medium text-foreground">
              Logomarca do cursinho
            </span>
            <p className="text-caption text-muted-foreground">Recomendado 300x300</p>
            <Button
              variant="outline"
              disabled={!editable}
              onClick={openFileSelector}
              className="bg-page w-28 h-10 border-border text-muted-foreground hover:bg-muted"
            >
              Mudar
            </Button>
          </div>
          <div>
            {currentThumbnail ? (
              <img src={currentThumbnail} alt="Logo" />
            ) : (
              <span className="text-muted-foreground text-body font-medium">Logo</span>
            )}
          </div>
        </div>

        {/* Seção de Contrato */}
        <div className="space-y-3">
          <span className="block text-body font-medium text-foreground">
            Contrato
          </span>
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2 px-3 py-2 bg-muted border border-border rounded-md group">
              <div className="w-4 h-4 bg-muted-foreground rounded-sm"></div>
              <span
                className={`text-body text-muted-foreground flex items-center gap-1 ${
                  prepCourse.agreement && !selectedAgreement
                    ? "cursor-pointer hover:text-primary hover:underline"
                    : ""
                }`}
                {...(prepCourse.agreement && !selectedAgreement
                  ? propsDeBotao(handleDownloadAgreement)
                  : {})}
                title={
                  prepCourse.agreement && !selectedAgreement
                    ? "Clique para baixar o contrato"
                    : ""
                }
              >
                {agreementFileName}
                {prepCourse.agreement && !selectedAgreement && (
                  <Download className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                )}
              </span>
              {selectedAgreement && (
                <X
                  className="w-4 h-4 text-muted-foreground cursor-pointer hover:text-foreground"
                  onClick={removeSelectedAgreement}
                />
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                disabled={!editable}
                onClick={openAgreementFileSelector}
                className="bg-page w-fit border-border text-muted-foreground hover:bg-muted flex items-center gap-2"
              >
                <Cloud className="w-4 h-4" />
                Selecionar arquivo
              </Button>
              {selectedAgreement && (
                <Button
                  variant="outline"
                  disabled={!editable}
                  onClick={handleAgreementUpload}
                  className="bg-page w-fit border-border text-muted-foreground hover:bg-muted"
                >
                  Atualizar contrato
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap justify-between gap-3 pt-4 items-end">
        {/* Informações de parceria */}
        <div className="space-y-2">
          <p className="text-body text-muted-foreground">
            {/* Era o ano do updatedAt: qualquer edição "mudava" o ano de parceria. */}
            Ano de parceria: {new Date(prepCourse.createdAt).getFullYear()}
          </p>
          <p className="text-body text-muted-foreground">
            Última atualização:{" "}
            {new Date(prepCourse.updatedAt).toLocaleDateString("pt-BR")}
          </p>
        </div>

      </div>

      {/* Input file hidden para upload de imagem */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        style={{ display: "none" }}
      />

      {/* Input file hidden para upload de contrato */}
      <input
        ref={agreementInputRef}
        type="file"
        accept=".pdf"
        onChange={handleAgreementFileChange}
        style={{ display: "none" }}
      />

      <AlertDialog
        open={modals.modalInativar.isOpen}
        onOpenChange={(aberto) => !aberto && modals.modalInativar.close()}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Inativar o representante?</AlertDialogTitle>
            <AlertDialogDescription>
              {prepCourse.representative?.name} perde o acesso ao cursinho, que
              ficará sem representante. Reativar depois não devolve o cargo.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleInativarRepresentante}
            >
              Inativar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {modals.modalConvidar.isOpen && (
        <InviteRepresentativeDialog
          prepCourse={prepCourse}
          onClose={modals.modalConvidar.close}
          onChanged={(mudou) => {
            mudar(mudou);
            setEditable(false);
          }}
        />
      )}
    </div>
  );
};
