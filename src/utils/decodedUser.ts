import { AuthProps } from "../store/auth";
import { jwtDecoded } from "./jwt";

/** dd/mm/aaaa; sem data (conta nova, token enxuto), `undefined`. */
function dataDeNascimento(birthday?: string | null) {
  if (!birthday) return undefined;
  const data = new Date(birthday.replace("Z", ""));
  if (Number.isNaN(data.getTime())) return undefined;
  const dia = String(data.getDate()).padStart(2, "0");
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  return `${dia}/${mes}/${data.getFullYear()}`;
}

export function decoderUser(access_token: string) {
  const decoded = jwtDecoded(access_token);
  const { state } = decoded.user;
  const payload: AuthProps = {
    token: access_token,
    user: {
      ...decoded.user,
      birthday: dataDeNascimento(decoded.user.birthday),
      state: state ? decodeURIComponent(state) : undefined,
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    permissao: decoded.roles.reduce((obj: any, item: number) => {
      obj[item] = true;
      return obj;
    }, {}),
    profiles: decoded.profiles ?? ['common'],
  };
  return payload;
}
