import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "@/store/auth";
import { baixarCartao } from "./cartaoResposta/baixarCartao";
import { closeConversation } from "./chat/closeConversation";
import { getFirebaseToken } from "./chat/getFirebaseToken";
import { getMyPartnerPrepId } from "./chat/getMyPartnerPrepId";
import { initiateConversation } from "./chat/initiateConversation";
import { markRead } from "./chat/markRead";
import { CooldownError, openConversation } from "./chat/openConversation";
import { sendMessage } from "./chat/sendMessage";
import { resetDemand } from "./content/resetDemand";
import { uploadNewsAsset } from "./news/uploadNewsAsset";
import { exportAttendanceRecord } from "./prepCourse/attendanceRecord/exportAttendanceRecord";
import { refreshClassEssayAnalytics } from "./prepCourse/class/refreshClassEssayAnalytics";
import { refreshClassSimuladoAnalytics } from "./prepCourse/class/refreshClassSimuladoAnalytics";
import { getWaitingListInfo } from "./prepCourse/inscription/getWaitingList";
import { sendEmailWaitingList } from "./prepCourse/inscription/sendEmailWaitingList";
import { updateOrderWaitingListInfo } from "./prepCourse/inscription/updateOrderWaitingList";
import { updateWaitingListInfo } from "./prepCourse/inscription/updateWaitingList";
import { confirmEnrolled } from "./prepCourse/student/confirmEnrolled";
import { enrollmentCancelled } from "./prepCourse/student/enrollment-cancelled";
import { reactiveEnrolled } from "./prepCourse/student/reactive-enrolled";
import { rejectStudent } from "./prepCourse/student/rejectStudent";
import { resetStudent } from "./prepCourse/student/resetStudent";
import { sendEmailDeclarationInterest } from "./prepCourse/student/sendEmailDeclarationInterest";
import { scheduleEnrolled } from "./prepCourse/student/scheduleEnrolled";
import { updateSelectEnrolledInfo } from "./prepCourse/student/updateEnrolledInfo";
import { updateIsFreeInfo } from "./prepCourse/student/updateIsFreeInfo";
import { uploadProfileImage } from "./prepCourse/student/uploadProfileImage";
import { uploadAsset } from "./question/uploadAsset";

/** tickets/095: parado por mais de 15 minutos, o serviço renova a sessão. */
const token = (exp: number) =>
  `x.${btoa(JSON.stringify({ exp, user: { id: "u1" }, roles: [] }))}.y`;
const VENCIDO = token(1000000000); // 2001
const NOVO = token(4102444800); // 2100
const FOTO = new File(["x"], "foto.png", { type: "image/png" });
const DIA = new Date(0);

const fetchMock = vi.fn();
const daApi = () => fetchMock.mock.calls.filter(([url]) => !url.endsWith("/user/refresh"));
let resposta: () => Response;

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  resposta = () => new Response("{}", { status: 200 });
  fetchMock.mockReset().mockImplementation(async (url: string) =>
    url.endsWith("/user/refresh")
      ? new Response(JSON.stringify({ access_token: NOVO }), { status: 200 })
      : resposta(),
  );
  URL.createObjectURL = vi.fn(() => "blob:x");
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  useAuthStore.setState({ data: { ...useAuthStore.getState().data, token: VENCIDO } });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("com o token vencido, renova e manda o novo", () => {
  it.each<[string, (t: string) => Promise<unknown>]>([
    ["lista de espera", (t) => getWaitingListInfo("i", t)],
    ["ordem da lista de espera", (t) => updateOrderWaitingListInfo("i", ["e"], t)],
    ["colocar na lista de espera", (t) => updateWaitingListInfo("i", "e", true, t)],
    ["e-mail da lista de espera", (t) => sendEmailWaitingList("i", t)],
    ["convocar", (t) => scheduleEnrolled("i", DIA, DIA, t)],
    ["confirmar matrícula", (t) => confirmEnrolled("e", "c", t)],
    ["recusar", (t) => rejectStudent("e", "motivo", t)],
    ["desfazer", (t) => resetStudent("e", t)],
    ["isento ou pagante", (t) => updateIsFreeInfo("e", true, t)],
    ["interesse em convocar", (t) => updateSelectEnrolledInfo("e", true, t)],
    ["cancelar matrícula", (t) => enrollmentCancelled("e", "motivo", t)],
    ["reativar matrícula", (t) => reactiveEnrolled("e", t)],
    ["foto da carteirinha", (t) => uploadProfileImage(FOTO, "e", t)],
    ["imagem de questão", (t) => uploadAsset(FOTO, t)],
    ["imagem de novidade", (t) => uploadNewsAsset(FOTO, t)],
    ["cartão-resposta", (t) => baixarCartao("s", t)],
    ["relatório de frequência", (t) => exportAttendanceRecord(t, "c", "a", "b", 25)],
    ["conectar ao chat", (t) => getFirebaseToken(t)],
    ["cursinho de quem atende", (t) => getMyPartnerPrepId(t)],
    ["abrir conversa", (t) => openConversation(t, { page: "/", userAgent: "", device: "mobile", browser: "" })],
    ["iniciar conversa", (t) => initiateConversation(t, "u", "oi")],
    ["enviar mensagem", (t) => sendMessage(t, "c", "oi")],
    ["marcar como lida", (t) => markRead(t, "c")],
    ["encerrar conversa", (t) => closeConversation(t, "c")],
    // Já usavam o fetchWrapper, mas `/reset` e `/refresh` no endereço impediam
    ["reabrir demanda", (t) => resetDemand("d", t)],
    ["atualizar análise de simulados", (t) => refreshClassSimuladoAnalytics("c", "all", t)],
    ["atualizar análise de redações", (t) => refreshClassEssayAnalytics("c", "current", t)],
  ])("%s", async (_, chamar) => {
    await chamar(VENCIDO);
    expect(daApi()).toHaveLength(1);
    expect(daApi()[0][1].headers.Authorization).toBe(`Bearer ${NOVO}`);
  });
});

describe("⚠️ a api recusou: a tela não pode dizer que deu certo", () => {
  const acoes: [string, () => Promise<unknown>][] = [
    ["convocar", () => scheduleEnrolled("i", DIA, DIA, NOVO)],
    ["recusar", () => rejectStudent("e", "motivo", NOVO)],
    ["desfazer", () => resetStudent("e", NOVO)],
    ["cancelar matrícula", () => enrollmentCancelled("e", "motivo", NOVO)],
    ["reativar matrícula", () => reactiveEnrolled("e", NOVO)],
  ];
  it.each(acoes)("%s: 403 diz que falta permissão; 400 traz o motivo; 502, o texto padrão", async (_, chamar) => {
    resposta = () => new Response('{"message":"Forbidden resource"}', { status: 403 });
    await expect(chamar()).rejects.toThrow("Você não tem permissão para");
    resposta = () => new Response('{"message":"Motivo da api"}', { status: 400 });
    await expect(chamar()).rejects.toThrow("Motivo da api");
    resposta = () => new Response("<html>", { status: 502 });
    await expect(chamar()).rejects.toThrow("Ops, ocorreu um problema na requisição.");
  });
});

it.each([
  ["da lista de espera", () => sendEmailWaitingList("i", NOVO), "send-waiting-list"],
  ["de convocação", () => sendEmailDeclarationInterest("e", NOVO), "declared-interest"],
])("⚠️ o e-mail %s não é repetido quando a conexão cai: sairia duas vezes", async (_, enviar, rota) => {
  fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
  vi.spyOn(console, "error").mockImplementation(() => {});
  await expect(enviar()).rejects.toThrow("Failed to fetch");
  expect(fetchMock.mock.calls.filter(([url]) => url.includes(rota))).toHaveLength(1);
});

it("o tempo de espera do chat (429) continua chegando à tela", async () => {
  resposta = () => new Response('{"retryAfterSeconds":42}', { status: 429 });
  const erro = await openConversation(NOVO, {
    page: "/", userAgent: "", device: "mobile", browser: "",
  }).catch((e: unknown) => e);
  expect(erro).toBeInstanceOf(CooldownError);
  expect(erro).toMatchObject({ retryAfterSeconds: 42 });
  await expect(sendMessage(NOVO, "c", "oi")).rejects.toThrow("Aguarde 42 segundos");
});
