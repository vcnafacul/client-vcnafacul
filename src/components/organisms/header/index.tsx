import { LOGIN_PATH, PARTNER_PREP, PARTNER_PREP_INSCRIPTION } from "@/routes/path";
import { comVoltar } from "@/utils/caminhoDeVolta";
import { useCallback, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";

import { ReactComponent as MenuIcon } from "../../../assets/icons/menu.svg";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Link } from "react-router-dom";
import { report } from "@/pages/homeLegacy/data";
import { ReactComponent as Reporticon } from "../../../assets/icons/warning.svg";
import { useBaseTemplateContext } from "../../../context/baseTemplateContext";
import { useAuthStore } from "../../../store/auth";
import { capitalize } from "../../../utils/capitalize";
import { SocialLink } from "../../molecules/followUs";
import Logged from "../../molecules/Logged";
import Logo from "../../molecules/logo";
import { ItemMenuProps } from "../../molecules/menuItems";
import { SinoDaCentral } from "../centralNotificacoes";
import MainMenu from "../mainMenu";
import MenuMobile from "../menuMobile";
import Sign from "../sign";
import { comNomeDoPainel, ehColaborador } from "./nomeDoPainel";

export interface HeaderData {
  pageLinks: ItemMenuProps[];
  socialLinks: SocialLink[];
  userNavigationSign: ItemMenuProps[];
  userNavigationLogged: ItemMenuProps[];
}

interface HeaderProps {
  solid: boolean;
  className?: string;
}

function Header({ solid, className }: HeaderProps) {
  const [openMenu, setOpenMenu] = useState(false);
  const {
    data: {
      token,
      user: { firstName, socialName, useSocialName },
      profiles,
      permissao,
    },
  } = useAuthStore();

  const { header, headerAction } = useBaseTemplateContext();
  const fecharMenu = useCallback(() => setOpenMenu(false), []);
  const menuDoUsuario = useMemo(
    () =>
      comNomeDoPainel(
        header.userNavigationLogged,
        ehColaborador(profiles ?? [], permissao ?? {}),
      ),
    [header.userNavigationLogged, profiles, permissao],
  );
  /*
    Na página de inscrição, o "Login" do topo leva o caminho dela: depois de
    entrar a pessoa volta para o formulário, e não para o dashboard (065-01).
  */
  const { pathname, search } = useLocation();
  const naInscricao = pathname.startsWith(
    `/${PARTNER_PREP}${PARTNER_PREP_INSCRIPTION}/`,
  );
  const entrarOuCadastrar = useMemo(
    () =>
      naInscricao
        ? header.userNavigationSign.map((item) =>
            item.Home_Menu_Item_id.link === LOGIN_PATH
              ? {
                  ...item,
                  Home_Menu_Item_id: {
                    ...item.Home_Menu_Item_id,
                    link: comVoltar(LOGIN_PATH, pathname + search),
                  },
                }
              : item,
          )
        : header.userNavigationSign,
    [header.userNavigationSign, naInscricao, pathname, search],
  );
  const nome = token
    ? capitalize(useSocialName ? socialName! : firstName)
    : undefined;

  return (
    // ⚠️ `print:hidden`: o relatório do simulado é impresso, e a folha
    // impressa não carrega o header do site — não faz sentido no papel e
    // rouba espaço do que o coordenador quer imprimir.
    <header className={`${className ?? ""} print:hidden`} id="header">
      <div className="md:container mx-auto h-full flex items-center">
        <div className="flex w-full justify-between items-center mx-4 md:mx-auto md:max-w-6xl">
          {/* O MenuMobile vem primeiro: o ☰ (gatilho) fica à esquerda do logo. */}
          <MenuMobile
            open={openMenu}
            onClose={fecharMenu}
            onOpen={() => setOpenMenu(true)}
            gatilho={
              // Com `headerAction` (o botão do menu lateral do dashboard,
              // #837) o ☰ do site sai: dois botões de menu no mesmo header
              // confundem.
              headerAction ? undefined : (
                <button
                  type="button"
                  aria-label="Abrir menu do site"
                  aria-expanded={openMenu}
                  className="md:hidden -ml-2 p-2"
                >
                  <MenuIcon
                    className={`${!solid ? "fill-white" : "fill-primary"}`}
                  />
                </button>
              )
            }
            itens={header.pageLinks}
            // O 4º item dos dados repete o link do Facebook (com ícone do
            // Twitter): só um ícone por endereço.
            redes={header.socialLinks.filter(
              (rede, i, todas) =>
                todas.findIndex(
                  (r) =>
                    r.Home_Menu_Item_id.link === rede.Home_Menu_Item_id.link,
                ) === i,
            )}
            entrar={token ? undefined : entrarOuCadastrar[1]}
            cadastrar={token ? undefined : entrarOuCadastrar[0]}
            nome={nome}
          />
          <Logo solid={solid} name />
          <MainMenu itemsMenu={header.pageLinks} solid={solid} />
          {!token ? (
            <Sign
              userNavigation={entrarOuCadastrar}
              solid={solid}
              className="items-center gap-2"
            />
          ) : (
            <div className="flex items-center gap-1">
              {/* Central de notificações (central-notificacoes, card 03). */}
              <SinoDaCentral solid={solid} />
              <Logged
                userNavigation={menuDoUsuario}
                userName={nome!}
                className={solid ? "text-foreground" : "text-white"}
              />
            </div>
          )}
        </div>
        <div>
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="Reportar um problema ou ideia"
              className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Reporticon className="hidden sm:block w-8 h-8" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {report.map((item, index) => (
                <DropdownMenuItem key={index} asChild>
                  <Link
                    to={item.Home_Menu_Item_id.link}
                    target={item.Home_Menu_Item_id.target}
                  >
                    {item.Home_Menu_Item_id.name}
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        {headerAction}
      </div>
    </header>
  );
}

export default Header;
