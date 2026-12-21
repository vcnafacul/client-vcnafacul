import { AuthUpdate } from "../../store/auth";
import fetchWrapper from "../../utils/fetchWrapper";
import { user } from "../urls";

export async function updateUser(token: string, data: AuthUpdate): Promise<void> {
    const response = await fetchWrapper(`${user}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(data)
    });

    if(response.status !== 200){
        // 403 com matrícula ativa (tickets/068 07): mostra o motivo que a api manda
        const corpo = await response.json().catch(() => null);
        throw new Error(
            (response.status === 403 && corpo?.message) ||
                `Erro ao atualizar informações do Usuário`
        );
    }
}
