import { Switch } from "@/components/ui/switch";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import ImageProfile from "@/components/molecules/imageProfile";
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
import PropValue from "@/components/molecules/PropValue";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Roles } from "@/enums/roles/roles";
import { useToastAsync } from "@/hooks/useToastAsync";
import { adminRemovePhotoCollaborator } from "@/services/prepCourse/collaborator/admin-remove-photo";
import { adminUploadPhotoCollaborator } from "@/services/prepCourse/collaborator/admin-upload-photo";
import { Afinidade } from "@/types/partnerPrepCourse/afinidades";
import { getColorFromName, getTextColorFromName } from "@/utils/getColorFromName";
import { formatDate } from "@/utils/date";
import { phoneMask } from "@/utils/phoneMask";
import { useEffect, useMemo, useState } from "react";
import { toast } from "@/lib/toast";
import { getCollaboratorFrentesEnriched } from "@/services/prepCourse/collaborator/get-collaborator-frentes";
import { useAuthStore } from "@/store/auth";
import { CollaboratorColumns } from "..";
import { TEXTO_SEM_FUNCAO } from "../columns";
import { nomeDosPerfis } from "@/lib/perfis";
import { ModalExcluirColaborador } from "./ModalExcluirColaborador";

interface ModalProps {
  handleClose: () => void;
  isOpen: boolean;
  collaborator: CollaboratorColumns;
  photoUrl?: string;
  /** `true` = deu certo. Os toasts ficam com quem chama. */
  handleActive: (id: string, actived: boolean) => Promise<boolean>;
  handleDescription: (id: string, description: string) => Promise<void>;
  onPhotoUpdated?: (
    collaboratorId: string,
    newPhotoKey: string,
  ) => Promise<void> | void;
  onPhotoRemoved?: (collaboratorId: string) => void;
  openUpdateRole: () => void;
  /**
   * Exclui (tickets/040): `roleId` vazio = sai sem perfil. `true` = deu certo.
   * Sem a prop, o botão não aparece.
   */
  handleExcluir?: (id: string, roleId?: string) => Promise<boolean>;
}

function toAfinidades(
  frentes: { id: string; nome: string; materia: string }[],
  materias: { id: string; nome: string }[]
): Afinidade[] {
  const materiaMap = new Map(materias.map((m) => [m.id, m.nome]));
  return frentes.map((f) => ({
    frenteId: f.id,
    frenteNome: f.nome,
    materiaId: f.materia,
    materiaNome: materiaMap.get(f.materia) ?? "",
    adicionadoEm: undefined as unknown as Date,
  }));
}

export function ShowInfo({
  collaborator,
  photoUrl,
  handleClose,
  isOpen,
  handleActive,
  handleDescription,
  onPhotoUpdated,
  onPhotoRemoved,
  openUpdateRole,
  handleExcluir,
}: ModalProps) {
  const [actived, setActived] = useState<boolean>(collaborator.actived);
  const [description, setDescription] = useState<string>(
    collaborator.description
  );
  const [loading, setLoading] = useState<string>("Atualizar");
  const [afinidades, setAfinidades] = useState<Afinidade[]>([]);
  const [frentesLoading, setFrentesLoading] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [confirmarRemocao, setConfirmarRemocao] = useState(false);
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const [salvandoAtivo, setSalvandoAtivo] = useState(false);
  const { data } = useAuthStore();
  const { token, permissao } = data;
  const ehDaPlataforma = !!permissao?.[Roles.alterarPermissao];
  const canEditPhotos = ehDaPlataforma;
  /** tickets/077 04: a função do representante só o projeto troca. */
  const ehRepresentante = !!collaborator.isRepresentative;
  const executeAsync = useToastAsync();
  const VITE_FTP_PROFILE = import.meta.env.VITE_FTP_PROFILE;

  const handlePhotoFileSelected = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || photoUploading) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Selecione um arquivo de imagem.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("A imagem não pode passar de 5 MB.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setPhotoUploading(true);
    await executeAsync({
      action: () =>
        adminUploadPhotoCollaborator(collaborator.id, formData, token),
      loadingMessage: "Atualizando foto...",
      successMessage: "Foto atualizada!",
      errorMessage: (err: Error) => err.message,
      onSuccess: (newPhotoKey: string) => {
        void onPhotoUpdated?.(collaborator.id, newPhotoKey);
      },
      onFinally: () => setPhotoUploading(false),
    });
  };

  const handleRemovePhoto = async () => {
    setConfirmarRemocao(false);
    await executeAsync({
      action: () => adminRemovePhotoCollaborator(collaborator.id, token),
      loadingMessage: "Removendo foto...",
      successMessage: "Foto removida!",
      errorMessage: (err: Error) => err.message,
      onSuccess: () => onPhotoRemoved?.(collaborator.id),
    });
  };

  /** Só ativar: inativar saiu da tela (2026-10-19). Ativado, a chave some. */
  const ativar = async () => {
    setSalvandoAtivo(true);
    try {
      if (await handleActive(collaborator.id, true)) setActived(true);
    } finally {
      setSalvandoAtivo(false);
    }
  };

  const fotoSrc = collaborator.photo
    ? photoUrl || `${VITE_FTP_PROFILE}${collaborator.photo}`
    : "";

  useEffect(() => {
    if (!isOpen || !collaborator?.id || !token) return;
    setFrentesLoading(true);
    getCollaboratorFrentesEnriched(collaborator.id, token)
      .then((res) => setAfinidades(toAfinidades(res.frentes, res.materias)))
      .catch(() => setAfinidades([]))
      .finally(() => setFrentesLoading(false));
  }, [isOpen, collaborator?.id, token]);

  const materiasUnicas = useMemo(
    () => Array.from(new Set(afinidades.map((a) => a.materiaNome).filter(Boolean))),
    [afinidades]
  );
  const frentesUnicas = useMemo(
    () => Array.from(new Set(afinidades.map((a) => a.frenteNome).filter(Boolean))),
    [afinidades]
  );

  return (
    <>
    <Dialog open={isOpen} onOpenChange={(aberto) => !aberto && handleClose()}>
      {/* tickets/059 D21: era max-w-[750px], então `lg`. R32: a descrição é digitada, clicar fora não fecha. */}
      <DialogContent
        size="lg"
        aria-describedby={undefined}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="sr-only">Informações do colaborador</DialogTitle>
        </DialogHeader>
        <DialogBody>
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-8">
          {/*
            Mesmo componente da foto do perfil: círculo com editar e, havendo
            foto, remover. Quem não pode editar só vê a foto.
          */}
          {canEditPhotos ? (
            <div className="shrink-0">
              <ImageProfile
                src={fotoSrc}
                onChange={handlePhotoFileSelected}
                deleteImage={() => setConfirmarRemocao(true)}
              />
            </div>
          ) : (
            collaborator.photo && (
              <img
                className="rounded-full object-cover shadow-md w-40 h-40 shrink-0"
                src={fotoSrc}
                alt={collaborator.name}
              />
            )
          )}
          <div className="flex flex-col gap-2 w-full">
            {frentesLoading ? (
              <div className="text-body text-muted-foreground italic">Carregando...</div>
            ) : (materiasUnicas.length > 0 || frentesUnicas.length > 0) ? (
              <div className="flex flex-col gap-2">
                {materiasUnicas.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {materiasUnicas.map((nome) => (
                      <Badge
                        key={nome}
                        variant="secondary"
                        className={`inline-flex items-center px-3 py-1 text-caption ${getColorFromName(nome)} ${getTextColorFromName(nome)}`}
                      >
                        {nome}
                      </Badge>
                    ))}
                  </div>
                )}
                {frentesUnicas.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {frentesUnicas.map((nome) => (
                      <Badge
                        key={nome}
                        variant="secondary"
                        className={`inline-flex items-center px-3 py-1 text-caption ${getColorFromName(nome)} ${getTextColorFromName(nome)}`}
                      >
                        {nome}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            ) : null}
            <div className="bg-primary p-2 rounded-sm shadow-md">
              <PropValue
                prop="Função"
                value={nomeDosPerfis(collaborator.roles, TEXTO_SEM_FUNCAO)}
                className="text-primary-foreground"
              />
            </div>
            <PropValue
              prop="Nome"
              value={collaborator.name}
            />
            <PropValue
              prop="Email"
              value={collaborator.email}
              className="break-all"
            />
            <PropValue prop="Telefone" value={phoneMask(collaborator.phone)} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
          {/*
            ⚠️ **Inativar não existe mais nesta tela** (2026-10-19): a saída de um
            colaborador é "Excluir do cursinho". A chave só aparece para quem está
            inativo, para reativar — e some depois de ativado.
          */}
          {!actived && (
            <div className="sm:col-start-2 md:justify-self-end">
              <PropValue
                prop="Ativar"
                value={
                  <Switch
                    aria-label="Ativar"
                    checked={false}
                    disabled={salvandoAtivo}
                    onCheckedChange={ativar}
                  />
                }
              />
            </div>
          )}
          <div className="sm:col-span-2 flex flex-col sm:flex-row gap-2">
            <Field label="Descrição" className="flex-1">
              <Input
                id="description"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </Field>
            <Button variant="primary" size="lg"
              onClick={() => {
                setLoading("Atualizando...");
                handleDescription(collaborator.id, description)
                  .catch((e) => toast.error(e.message))
                  .finally(() => setLoading("Atualizar"));
              }}
              className="w-full sm:w-64 font-normal"
              disabled={loading === "Atualizando..."}
            >
              {loading}
            </Button>
          </div>
          <div className="col-span-1 sm:col-span-2 bg-muted p-2 rounded-sm shadow-md">
            <PropValue
              prop="Último Acesso"
              value={formatDate(collaborator.lastAccess?.toString(), "dd/MM/yyyy HH:mm")}
            />
          </div>
        </div>
        {ehRepresentante && (
          <Alert title="Representante do cursinho" className="mt-4">
            {ehDaPlataforma
              ? "Não pode ser excluído enquanto estiver no cargo."
              : "Só a administração do projeto pode trocar a função dele. Ele não pode ser excluído enquanto estiver no cargo."}
          </Alert>
        )}
        </DialogBody>
        <DialogFooter>
          <Button
            onClick={openUpdateRole}
            variant="outline"
            disabled={ehRepresentante && !ehDaPlataforma}
          >
            Editar Função
          </Button>
          {handleExcluir && (
            <Button
              onClick={() => setConfirmarExclusao(true)}
              variant="destructive"
              disabled={ehRepresentante}
            >
              Excluir do cursinho
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
      {handleExcluir && confirmarExclusao && (
        <ModalExcluirColaborador
          isOpen={confirmarExclusao}
          handleClose={() => setConfirmarExclusao(false)}
          nome={collaborator.name}
          handleExcluir={(roleId) => handleExcluir(collaborator.id, roleId)}
        />
      )}
      <AlertDialog
        open={confirmarRemocao}
        onOpenChange={(aberto) => {
          if (!aberto) {
            setConfirmarRemocao(false);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover a foto do colaborador?</AlertDialogTitle>
            <AlertDialogDescription>
              A foto também sai da página pública do cursinho.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleRemovePhoto}
            >
              Remover foto
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
