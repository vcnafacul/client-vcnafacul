import { FilterProps } from "@/components/atoms/filter";
import type { FiltroSelectProps } from "@/components/dashV2/FiltroSelect";
import { useEffect, useRef, useState } from "react";
import { toast } from "@/lib/toast";
import { CardDash } from "../../components/molecules/cardDash";
import { DashListTemplate, type DashAction } from "@/components/dashV2";
import {
  colunasComAtivo,
  colunasDeUsuario,
  funcaoDoUsuario,
} from "./columns";
import { SEM_PERFIL } from "@/lib/perfis";
import getPartnerPrepCourse from "@/services/prepCourse/prepCourse/getPartnerPrepCourse";
import { DashCardContext } from "../../context/dashCardContext";
import { StatusEnum } from "../../enums/generic/statusEnum";
import { getRoles } from "../../services/roles/getRoles";
import { getUsersRole } from "../../services/roles/getUsersRole";
import { updateUserRole } from "../../services/roles/updateUserRole";
import { useAuthStore } from "../../store/auth";
import { UserRole } from "../../types/roles/UserRole";
import { Role } from "../../types/roles/role";
import { Paginate } from "../../utils/paginate";
import { dashRoles } from "./data";
import ModalEditRole from "./modals/ModalEditRole";
import ModalNewRole from "./modals/ModalNewRole";
import ModalRole from "./modals/ModalRole";
import ModalSendEmail from "./modals/ModalSendEmail";
import ModalDoUsuario from "./modals/ModalDoUsuario";
import { useModals } from "@/hooks/useModal";

function DashRoles() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [usersRole, setUsersRole] = useState<UserRole[]>([]);
  const [userRoleSelect, setUserRoleSelect] = useState<UserRole | null>();
  const [filterText, setFilterText] = useState<string>("");
  const [roleFilter, setRoleFilter] = useState<string>("0");
  const [cursinhos, setCursinhos] = useState<{ id: string; name: string }[]>([]);
  const [partnerFilter, setPartnerFilter] = useState<string>("0");
  const dataRef = useRef<UserRole[]>([]);
  /*
    ⚠️ **1000, o teto da api** (card 03 de `tela-de-usuarios`). O V2 pagina no
    CLIENTE, sobre o conjunto que chegou — não pede a próxima página ao rolar,
    como o V1 fazia. Com a busca dando match (card 02), 1000 é muito; se
    passar, a tela avisa em vez de esconder.
  */
  const limitCards = 1000;
  const [carregando, setCarregando] = useState(false);
  /** Já houve busca? Antes dela a tela está vazia de propósito. */
  const [buscou, setBuscou] = useState(false);
  const [totalNoServidor, setTotalNoServidor] = useState(0);

  const modals = useModals([
    "modalUserRole",
    "modalNewRole",
    "modalEditRole",
    "modalSendEmail",
    "modalUserModal",
  ]);

  const {
    data: { token },
  } = useAuthStore();
  const cardTransformation = (ur: UserRole): CardDash => ({
    id: ur.user.id,
    title: ur.user.firstName + " " + ur.user.lastName,
    status: ur.user.deletedAt ? StatusEnum.Rejected : StatusEnum.Approved,
    infos: [
      { field: "Email", value: ur.user.email },
      { field: "Telefone", value: ur.user.phone },
      { field: "Função", value: funcaoDoUsuario(ur) },
    ],
  });

  const onClickCard = (userId: string) => {
    setUserRoleSelect(usersRole.find((user) => user.user.id === userId));
    // Card 05: a linha abre o modal do usuário; a troca de função é um passo dentro dele.
    modals.modalUserModal.open();
  };

  const handleUpdateUserRole = (roleId: string) => {
    if (!userRoleSelect) return;

    updateUserRole(userRoleSelect.user.id, roleId, token)
      .then(() => {
        const roleName = roles.find((r) => r.id === roleId)?.name ?? "";
        // A troca de função grava **um** perfil (a tela de vários é o 07a/08a).
        const updatedUserRole: UserRole = {
          ...userRoleSelect,
          roleId,
          roleName,
          roles: [{ id: roleId, name: roleName }],
        };
        updatedUserRole.user.updatedAt = new Date();

        setUsersRole(
          usersRole.map((ur) =>
            ur.user.id === userRoleSelect.user.id ? updatedUserRole : ur,
          ),
        );
        setUserRoleSelect(updatedUserRole);
        // Fecha só a troca: o modal do usuário fica, já com a função nova.
        modals.modalUserRole.close();

        toast.success(
          `Atualização da permissão do usuário ${userRoleSelect.user.firstName} feita com sucesso`,
        );
      })
      .catch((error: Error) => {
        toast.error(
          `${error.message} - Usuário ${userRoleSelect.user.firstName}`,
        );
      });
  };

  const handleNewRole = (role: Role) => {
    const newRoles = [...roles, role];
    setRoles(newRoles);
  };

  const activeRoleId = roleFilter !== "0" ? roleFilter : "";
  const activePartnerId = partnerFilter !== "0" ? partnerFilter : "";

  /*
    ⚠️ **Sem reordenar aqui.** Antes o client ordenava por primeiro nome só a
    página que chegava — com paginação, isso mentia. Agora a ordenação é a da
    tabela, sobre o conjunto inteiro.

    ⚠️ Recebe o texto por parâmetro: no Enter, o estado `filterText` ainda
    pode estar no valor anterior (o campo do V2 tem debounce).
  */
  const getUsers = (
    texto: string = filterText,
    partnerId: string = activePartnerId,
  ) => {
    setCarregando(true);
    getUsersRole(token, 1, limitCards, texto, activeRoleId, partnerId)
      .then((res) => {
        setUsersRole(res.data ?? []);
        setTotalNoServidor(res.totalItems ?? res.data?.length ?? 0);
        dataRef.current = res.data;
      })
      .catch((error: Error) => {
        toast.error(error.message);
        setUsersRole([]);
        setTotalNoServidor(0);
      })
      .finally(() => {
        setCarregando(false);
        setBuscou(true);
      });
  };

  useEffect(() => {
    getRoles(token)
      .then((res) => {
        setRoles(res.data);
      })
      .catch((error: Error) => {
        toast.error(error.message);
        setRoles([]);
      });
    // O mesmo teto de 1000 da api; a lista é da plataforma inteira.
    getPartnerPrepCourse(token, 1, 1000)
      .then((res) =>
        setCursinhos(
          res.data
            .map((c) => ({ id: c.id, name: c.geo?.name ?? "" }))
            .sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
        ),
      )
      .catch(() => setCursinhos([]));
  }, [token]);

  const getMoreCards = async (page: number): Promise<Paginate<UserRole>> => {
    return await getUsersRole(
      token,
      page,
      limitCards,
      filterText,
      activeRoleId,
      activePartnerId,
    );
  };

  const ShowUserRole = () => {
    if (!modals.modalUserRole.isOpen || !userRoleSelect) return null;

    const currentRole: Role = {
      id: userRoleSelect.roleId ?? "",
      name: userRoleSelect.roleId ? userRoleSelect.roleName : "",
    };

    return (
      <ModalRole
        roles={roles.filter((r) => r.name !== "Todos")}
        updateUserRole={handleUpdateUserRole}
        role={currentRole}
        isOpen={modals.modalUserRole.isOpen}
        handleClose={() => modals.modalUserRole.close()}
      />
    );
  };

  const ShowNewRole = () => {
    return !modals.modalNewRole.isOpen ? null : (
      <ModalNewRole
        handleNewRole={handleNewRole}
        isOpen={modals.modalNewRole.isOpen}
        handleClose={() => modals.modalNewRole.close()}
      />
    );
  };

  const ShowEditRole = () => {
    return !modals.modalEditRole.isOpen ? null : (
      <ModalEditRole
        isOpen={modals.modalEditRole.isOpen}
        handleClose={() => modals.modalEditRole.close()}
      />
    );
  };

  const ShowSendEmailModal = () => {
    return !modals.modalSendEmail.isOpen ? null : (
      <ModalSendEmail
        isOpen={modals.modalSendEmail.isOpen}
        handleClose={() => modals.modalSendEmail.close()}
      />
    );
  };

  const selectFiltes: FiltroSelectProps[] = roles.length
    ? [
        {
          "aria-label": "Perfil",
          // "0" é o estado inicial do filtro: declarado como opção, sem depender da primeira função da lista.
          options: [
            { id: "0", name: "Todos os perfis" },
            ...roles.map((r) => ({ id: r.id, name: r.name })),
            // tickets/066: quem não tem perfil (contas novas, inativados) é aluno.
            { id: SEM_PERFIL, name: "Sem perfil" },
          ],
          value: roleFilter,
          setState: setRoleFilter,
        },
      ]
    : [];

  /*
    ⚠️ **Escolher o cursinho já é a busca** (card 06) — a única exceção ao
    "não traz nada de início": listar os colaboradores de um cursinho sem
    digitar nome é o caso de uso. Voltar para "todos" depois de ter buscado
    refaz a busca sem o filtro; antes de buscar, não traz nada.
  */
  if (cursinhos.length) {
    selectFiltes.push({
      "aria-label": "Cursinho",
      options: [{ id: "0", name: "Todos os cursinhos" }, ...cursinhos],
      defaultValue: partnerFilter,
      setState: (valor: string) => {
        setPartnerFilter(valor);
        if (valor !== "0" || buscou) getUsers(filterText, valor !== "0" ? valor : "");
      },
    });
  }


  const filterProps: FilterProps = {
    filtrar: (e: React.ChangeEvent<HTMLInputElement>) =>
      setFilterText(e.target.value),
    placeholder: "Busque por nome, sobrenome ou email",
    defaultValue: filterText,
    keyDown: () => getUsers(),
  };

  /*
    ⚠️ **As mesmas quatro ações de antes**, agora por papel: buscar é a
    primária; as de função e email, secundárias.
  */
  const acoes: {
    primary: DashAction;
    secondary: DashAction[];
  } = {
    primary: { id: "buscar", label: "Buscar", onClick: () => getUsers() },
    secondary: [
      {
        id: "nova-funcao",
        label: "Nova Função",
        onClick: () => {
          setUserRoleSelect(null);
          modals.modalNewRole.open();
        },
      },
      {
        id: "editar-funcoes",
        label: "Editar Funções",
        onClick: () => modals.modalEditRole.open(),
      },
      {
        id: "enviar-email",
        label: "Enviar Email",
        onClick: () => modals.modalSendEmail.open(),
      },
    ],
  };

  /*
    ⚠️ Passou do teto: avisar, e não cortar calado. Com a busca por palavras,
    é raro — mas "só a função" (sem nome) pode passar.
  */
  const aviso =
    totalNoServidor > usersRole.length ? (
      <p data-aviso-limite className="px-4 py-2 text-caption text-muted-foreground">
        Mostrando {usersRole.length} de {totalNoServidor} — refine a busca para
        ver os demais.
      </p>
    ) : undefined;

  return (
    <DashCardContext.Provider
      value={{
        title: dashRoles.title,
        entities: usersRole,
        setEntities: setUsersRole,
        onClickCard,
        getMoreCards,
        cardTransformation,
        limitCards,
        selectFiltes,
        filterProps,
      }}
    >
      {/*
        ⚠️ **Continua sem trazer nada de início** — decisão do card 03: a
        tabela só enche com o que der match. O vazio antes da busca convida a
        buscar; depois dela, diz que não achou.
      */}
      <DashListTemplate<UserRole>
        columns={activePartnerId ? colunasComAtivo : colunasDeUsuario}
        actions={acoes}
        state={carregando ? "loading" : "idle"}
        headerSlot={aviso}
        defaultSort={{ columnId: "nome", direction: "asc" }}
        onSearchSubmit={(texto) => getUsers(texto)}
        textoVazio={
          buscou
            ? "Nenhum usuário encontrado para esta busca."
            : "Busque por nome, sobrenome ou email."
        }
      />
      {/*
        ⚠️ JSX direto, e não um componente definido aqui dentro como os
        outros: um componente recriado a cada render remonta o modal — e ele
        buscaria o resumo de novo a cada tecla na busca.
      */}
      {modals.modalUserModal.isOpen && userRoleSelect && (
        <ModalDoUsuario
          isOpen
          userId={userRoleSelect.user.id}
          funcao={funcaoDoUsuario(userRoleSelect)}
          handleClose={() => modals.modalUserModal.close()}
          openUpdateRole={() => modals.modalUserRole.open()}
        />
      )}
      {ShowUserRole()}
      {ShowNewRole()}
      {ShowEditRole()}
      {ShowSendEmailModal()}
    </DashCardContext.Provider>
  );
}

export default DashRoles;
