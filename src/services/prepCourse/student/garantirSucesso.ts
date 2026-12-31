import { mensagemDeErro } from "@/utils/mensagemDeErro";

/**
 * ⚠️ Qualquer resposta que não seja de sucesso vira erro (tickets/095): antes só
 * 400, 404 e 500 viravam, e com 401, 403 ou 409 a tela dizia "com sucesso" sem
 * nada ter mudado.
 * @param acao - completa "Você não tem permissão para…"
 */
export async function garantirSucesso(response: Response, acao: string): Promise<void> {
  if (response.ok) return;
  const corpo = await response.json().catch(() => null);
  throw new Error(
    mensagemDeErro(
      { status: response.status, message: corpo?.message },
      acao,
      "Ops, ocorreu um problema na requisição. Tente novamente!",
    ),
  );
}
