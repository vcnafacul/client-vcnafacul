import { lazy, Suspense } from "react";
import { podeVerBanco } from "@/pages/dashQuestionNew/permissoesDoBanco";
import Analytics from "@/pages/analytics";
import { ConfirmEnrolled } from "@/pages/confirmEnrolled";
import EnrollmentConfirmation from "@/pages/enrollmentConfirmation";
import ConviteColaborador from "@/pages/conviteColaborador";
import ManagerCollaborator from "@/pages/managerCollaborator";
import PaginaCursinhoEdicao from "@/pages/paginaCursinhoEdicao";
import PaginaCursinhoPublica from "@/pages/paginaCursinhoPublica";
import PaginaNaoEncontrada from "@/pages/paginaNaoEncontrada";
import { PartnerClass } from "@/pages/partnerClass";
import { PartnerClassWithStudents } from "@/pages/partnerClassWithStudents";
import PartnerPrepForm from "@/pages/partnerPrepForm";
import { PartnerPrepInscriptionManager } from "@/pages/partnerPrepInscriptionManager";
import { PartnerPrepInscritionStudentManager } from "@/pages/partnerPrepInscritionStudentManager";
import PartnerPrepManager from "@/pages/partnerPrepManager";
import RegistrationMonitor from "@/pages/registrationMonitor";
import { StudentsEnrolled } from "@/pages/studentsEnrolled";
import GlobalFormPage from "@/pages/globalForm";
import SupportPage from "@/pages/support";
import AdminSupportPage from "@/pages/admin/support";
import PartnerSupportPage from "@/pages/dash/suporte-cursinho";
import DashHome from "../pages/dashHome";
import QuemSomosPage from "../pages/quemSomos";
import EssayWrite from "../pages/essayWrite";
import EssayResult from "../pages/essayResult";
import EssayHistory from "../pages/essayHistory";
import EssayThemeAdmin from "../pages/essayThemeAdmin";
import EssayReviewList from "../pages/essayReviewList";
import EssayReviewDetail from "../pages/essayReviewDetail";
import EssayViewDetail from "../pages/essayViewDetail";
import ReviewSingle from "../pages/essayViewDetail/ReviewSingle";
import { Route, Routes } from "react-router-dom";
import DashTemplate from "../components/templates/dashTemplate";
import { Roles } from "../enums/roles/roles";
import Account from "../pages/account";
import { ConfirmEmailPage } from "../pages/confirmEmail";
import Dashboard from "../pages/dashboard";
import DashContent from "../pages/dashContent";
import DashGeo from "../pages/dashGeo";
import DashNews from "../pages/dashNews";
import DashPush from "../pages/dashPush";
import DashProva from "../pages/dashProvas";
import PartnerPrepProvas from "../pages/partnerPrepProvas";
import RelatorioSimulado from "../pages/relatorioSimulado";
import DashQuestionNew from "../pages/dashQuestionNew";
import DashRoles from "../pages/dashRoles";
import Forgot from "../pages/forgot";
import Login from "../pages/login";
import Logout from "../pages/logout";
import MainSimulate from "../pages/mainSimulate";
import Materia from "../pages/materia";
import NewsPage from "../pages/newsPage";
import { PartnerPrepInscription } from "../pages/partnerPrepInscription";
import Register from "../pages/register";
import CadastroGoogle from "../pages/cadastroGoogle";
import GoogleRetorno from "../pages/googleRetorno";
import { Reset } from "../pages/reset";
import Simulate from "../pages/simulate";
import { SimulationHistories } from "../pages/simulationHistories";
import { SimulationHistory } from "../pages/simulationHistory";
import Subject from "../pages/subject";
import { useAuthStore } from "../store/auth";
import { BaseRoutes } from "./baseRoutes";
import { HeroRoutes } from "./heroRoutes";
import {
  QUEM_SOMOS_PATH,
  HOME_LEGACY_PATH,
  ACCOUNT_PATH,
  CONFIRM_EMAIL,
  CONTENT,
  DASH,
  DASH_ANALYTICS,
  DASH_CONTENT,
  DASH_GEOLOCATION,
  DASH_GLOBAL_FORM,
  DASH_HOME,
  DASH_NEWS,
  DASH_PUSH,
  DASH_PROVAS,
  DASH_QUESTION,
  DASH_ROLES,
  DASH_SUPPORT,
  DASH_PARTNER_SUPPORT,
  DECLARED_INTEREST,
  DEV_VITRINE,
  ENROLLMENT_CONFIRMATION,
  ESSAY_WRITE,
  ESSAY_HISTORY,
  ESSAY_THEME_ADMIN,
  ESSAY_REVIEW_CURSINHO,
  ESSAY_REVIEW_LIST,
  ESTUDO,
  FORGOT_PASSWORD_PATH,
  HOME_PATH,
  CONVITE_COLABORADOR,
  LOGIN_PATH,
  LOGOFF_PATH,
  MANAGER_COLLABORATOR,
  PARTNER_PAGINA,
  NEWS,
  PARTNER_CLASS,
  PARTNER_CLASS_FORM,
  PARTNER_CLASS_STUDENTS,
  PARTNER_INDICADORES,
  PARTNER_PREP,
  PARTNER_PREP_INSCRIPTION,
  PARTNER_PREP_MANAGER,
  PARTNER_PROVAS,
  REGISTER_PATH,
  GOOGLE_CADASTRO_PATH,
  GOOGLE_RETORNO_PATH,
  REGISTRATION_MONITOR,
  RELATORIO_PROVA,
  RELATORIO_SIMULADO,
  RESET_PASSWORD_PATH,
  SIMULADO,
  SIMULADO_HISTORIES,
  SIMULADO_RESPONDER,
  SIMULATE_METRICS,
  SUPORTE,
} from "./path";
import ProtectedRoute from "./protectedRoute";
import { rotasDoLocalizaCursinho } from "./localizaCursinhoRoutes";
import ProtectedRoutePermission from "./protectedRoutePermission";

const Home = lazy(() => import("../pages/homeV2"));
const HomeLegacy = lazy(() => import("../pages/homeLegacy"));
const IndicadoresCursinho = lazy(() => import("../pages/indicadoresCursinho"));
/*
  Vitrine de componentes (tickets/041): com `import.meta.env.DEV` falso no build,
  o Vite corta o ramo e o `import()` — o código da vitrine não vai para prod.
*/
const DevVitrine = import.meta.env.DEV
  ? lazy(() => import("../pages/devVitrine"))
  : null;

export function PlatformRoutes() {
  const { data } = useAuthStore();

  return (
    <Routes>
      {/* Aluno tem acesso */}

      <Route element={<ConfirmEmailPage />} path={CONFIRM_EMAIL} />
      <Route element={<BaseRoutes />}>
        <Route element={<HeroRoutes />}>
          <Route
            path={HOME_PATH}
            element={
              <Suspense fallback={null}>
                <Home />
              </Suspense>
            }
          />
          <Route
            path={HOME_LEGACY_PATH}
            element={
              <Suspense fallback={null}>
                <HomeLegacy />
              </Suspense>
            }
          />
          <Route path={NEWS} element={<NewsPage />} />
        </Route>
        <Route path={QUEM_SOMOS_PATH} element={<QuemSomosPage />} />
        <Route path={LOGIN_PATH} element={<Login />} />
        <Route path={FORGOT_PASSWORD_PATH} element={<Forgot />} />
        <Route path={LOGOFF_PATH} element={<Logout />} />
        <Route path={RESET_PASSWORD_PATH} element={<Reset />} />
        <Route path={REGISTER_PATH} element={<Register />} />
        <Route path={GOOGLE_CADASTRO_PATH} element={<CadastroGoogle />} />
        <Route path={GOOGLE_RETORNO_PATH} element={<GoogleRetorno />} />
        {rotasDoLocalizaCursinho()}
        <Route path={CONVITE_COLABORADOR} element={<ConviteColaborador />} />
        <Route
          path={`${DECLARED_INTEREST}/:inscriptionId`}
          element={<ConfirmEnrolled />}
        />
        <Route
          path={ENROLLMENT_CONFIRMATION}
          element={<EnrollmentConfirmation />}
        />
      </Route>

      <Route
        path={SIMULADO_RESPONDER}
        element={
          <ProtectedRoute>
            <Simulate />
          </ProtectedRoute>
        }
      />

      <Route
        path={SUPORTE}
        element={
          <ProtectedRoute>
            <SupportPage />
          </ProtectedRoute>
        }
      />

      <Route path={PARTNER_PREP} element={<BaseRoutes />}>
        <Route
          path={`${PARTNER_PREP_INSCRIPTION}/:hashInscriptionId`}
          element={<PartnerPrepInscription />}
        />
        {/* tickets/025: 1 segmento — não disputa com `inscricao/:hash`. */}
        <Route path=":slug" element={<PaginaCursinhoPublica />} />
      </Route>

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashTemplate hasMenu />
          </ProtectedRoute>
        }
      >
        <Route
          path={REGISTRATION_MONITOR}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.visualizarMinhasInscricoes]}
            >
              <RegistrationMonitor />
            </ProtectedRoutePermission>
          }
        />
        <Route
          path={PARTNER_CLASS_FORM}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.gerenciarFormulario]}
            >
              <PartnerPrepForm />
            </ProtectedRoutePermission>
          }
        />
        <Route
          path={DASH_GLOBAL_FORM}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.gerenciarFormularioGlobal]}
            >
              <GlobalFormPage />
            </ProtectedRoutePermission>
          }
        />
        <Route
          path={DASH_ANALYTICS}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.criarQuestao]}
            >
              <Analytics />
            </ProtectedRoutePermission>
          }
        />
        <Route
          path={PARTNER_PREP_INSCRIPTION}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.gerenciarProcessoSeletivo]}
            >
              <PartnerPrepInscriptionManager />
            </ProtectedRoutePermission>
          }
        />
        <Route
          path={PARTNER_PAGINA}
          element={
            <ProtectedRoutePermission
              permission={
                data.permissao[Roles.gerenciarPermissoesCursinho] ||
                data.permissao[Roles.gerenciarEstudantes]
              }
            >
              <PaginaCursinhoEdicao />
            </ProtectedRoutePermission>
          }
        />
        <Route
          path={MANAGER_COLLABORATOR}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.gerenciarColaboradores]}
            >
              <ManagerCollaborator />
            </ProtectedRoutePermission>
          }
        />
        <Route
          path={PARTNER_CLASS}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.visualizarTurmas]}
            >
              <PartnerClass />
            </ProtectedRoutePermission>
          }
        />
        <Route
          path={`${PARTNER_PREP_INSCRIPTION}/:inscriptionId`}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.gerenciarProcessoSeletivo]}
            >
              <PartnerPrepInscritionStudentManager />
            </ProtectedRoutePermission>
          }
        />
        <Route
          path={`${PARTNER_CLASS}/:hashClassId`}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.visualizarTurmas]}
            >
              <PartnerClassWithStudents />
            </ProtectedRoutePermission>
          }
        />
        <Route
          path={PARTNER_CLASS_STUDENTS}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.visualizarEstudantes]}
            >
              <StudentsEnrolled />
            </ProtectedRoutePermission>
          }
        />
        <Route
          path={PARTNER_INDICADORES}
          element={
            <ProtectedRoutePermission
              permission={
                data.permissao[Roles.visualizarEstudantes] ||
                data.permissao[Roles.gerenciarEstudantes] ||
                data.permissao[Roles.alterarPermissao]
              }
            >
              <Suspense fallback={null}>
                <IndicadoresCursinho />
              </Suspense>
            </ProtectedRoutePermission>
          }
        />
        <Route path={DASH} element={<Dashboard />} />
        <Route path={SIMULADO} element={<MainSimulate />} />
        <Route path={SIMULADO_HISTORIES} element={<SimulationHistories />} />

        <Route
          path={`${SIMULADO}${SIMULATE_METRICS}:historicId`}
          element={<SimulationHistory />}
        />

        <Route path={`${ESTUDO}/:nomeMateria`} element={<Materia />} />
        <Route path={`${CONTENT}/:nameSubject/:id`} element={<Subject />} />
        <Route path={ACCOUNT_PATH} element={<Account />} />
        <Route
          path={DASH_QUESTION}
          element={
            <ProtectedRoutePermission permission={podeVerBanco(data.permissao)}>
              <DashQuestionNew />
            </ProtectedRoutePermission>
          }
        />
        <Route
          path={DASH_GEOLOCATION}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.validarCursinho]}
            >
              <DashGeo />
            </ProtectedRoutePermission>
          }
        />
        <Route
          path={DASH_ROLES}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.alterarPermissao]}
            >
              <DashRoles />
            </ProtectedRoutePermission>
          }
        />
        <Route
          path={DASH_SUPPORT}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.supportAgent]}
            >
              <AdminSupportPage />
            </ProtectedRoutePermission>
          }
        />
        <Route
          path={DASH_PARTNER_SUPPORT}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.partnerPrepSupportAgent]}
            >
              <PartnerSupportPage />
            </ProtectedRoutePermission>
          }
        />
        <Route
          path={DASH_HOME}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.alterarPermissao]}
            >
              <DashHome />
            </ProtectedRoutePermission>
          }
        />

        <Route
          path={DASH_PUSH}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.enviarNotificacao]}
            >
              <DashPush />
            </ProtectedRoutePermission>
          }
        />

        <Route
          path={DASH_NEWS}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.uploadNews]}
            >
              <DashNews />
            </ProtectedRoutePermission>
          }
        />

        <Route
          path={DASH_PROVAS}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.visualizarProvas]}
            >
              <DashProva />
            </ProtectedRoutePermission>
          }
        />

        <Route
          path={PARTNER_PROVAS}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.visualizarProvasCursinho]}
            >
              <PartnerPrepProvas />
            </ProtectedRoutePermission>
          }
        />

        {/*
          ⚠️ **Limitação conhecida:** `ProtectedRoutePermission` é um
          `<Navigate to={DASH} replace />` — quem não tem a permissão é
          redirecionado **calado**, sem nenhuma explicação. Isso está errado, é
          o comportamento de todas as rotas desta dash, e consertar é card
          próprio: não é para resolver aqui.
        */}
        <Route
          path={`${RELATORIO_SIMULADO}/:simuladoId`}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.gerenciarEstudantes]}
            >
              <RelatorioSimulado />
            </ProtectedRoutePermission>
          }
        />
        {/* tickets/034 — mesma tela e mesma permissão, recorte da prova. */}
        <Route
          path={`${RELATORIO_PROVA}/:provaId`}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.gerenciarEstudantes]}
            >
              <RelatorioSimulado tipo="prova" />
            </ProtectedRoutePermission>
          }
        />

        <Route
          path={DASH_CONTENT}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.visualizarDemanda]}
            >
              <DashContent />
            </ProtectedRoutePermission>
          }
        />

        <Route
          path={PARTNER_PREP_MANAGER}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.alterarPermissao]}
            >
              <PartnerPrepManager />
            </ProtectedRoutePermission>
          }
        />
        <Route path={ESSAY_WRITE} element={<EssayWrite />} />
        <Route path={`${ESSAY_WRITE}/:id`} element={<EssayResult />} />
        <Route path={ESSAY_HISTORY} element={<EssayHistory />} />
        <Route
          path={ESSAY_THEME_ADMIN}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.gerenciarTemas]}
            >
              <EssayThemeAdmin />
            </ProtectedRoutePermission>
          }
        />
        <Route
          path={ESSAY_REVIEW_LIST}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.revisarTodasRedacoes]}
            >
              <EssayReviewList mode="admin" />
            </ProtectedRoutePermission>
          }
        />
        <Route
          path={`${ESSAY_REVIEW_LIST}/:id`}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.revisarTodasRedacoes]}
            >
              <EssayReviewDetail />
            </ProtectedRoutePermission>
          }
        />
        <Route
          path={`${ESSAY_REVIEW_LIST}/:id/ver`}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.revisarTodasRedacoes]}
            >
              <EssayViewDetail />
            </ProtectedRoutePermission>
          }
        />
        <Route
          path={`${ESSAY_REVIEW_LIST}/:id/ver/:reviewId`}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.revisarTodasRedacoes]}
            >
              <ReviewSingle />
            </ProtectedRoutePermission>
          }
        />
        <Route
          path={ESSAY_REVIEW_CURSINHO}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.revisarRedacoes]}
            >
              <EssayReviewList mode="cursinho" />
            </ProtectedRoutePermission>
          }
        />
        <Route
          path={`${ESSAY_REVIEW_CURSINHO}/:id`}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.revisarRedacoes]}
            >
              <EssayReviewDetail />
            </ProtectedRoutePermission>
          }
        />
        <Route
          path={`${ESSAY_REVIEW_CURSINHO}/:id/ver`}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.revisarRedacoes]}
            >
              <EssayViewDetail />
            </ProtectedRoutePermission>
          }
        />
        <Route
          path={`${ESSAY_REVIEW_CURSINHO}/:id/ver/:reviewId`}
          element={
            <ProtectedRoutePermission
              permission={data.permissao[Roles.revisarRedacoes]}
            >
              <ReviewSingle />
            </ProtectedRoutePermission>
          }
        />
      </Route>
      {DevVitrine && (
        <Route
          path={`${DEV_VITRINE}/:componente?/:estado?`}
          element={
            <Suspense fallback={null}>
              <DevVitrine />
            </Suspense>
          }
        />
      )}
      {/* Endereço que não existe: 404 no lugar, sem trocar a URL (tickets/070).
          Dentro do BaseRoutes porque o BaseTemplate lê o cabeçalho e o rodapé dele. */}
      <Route element={<BaseRoutes />}>
        <Route path="*" element={<PaginaNaoEncontrada />} />
      </Route>
    </Routes>
  );
}
