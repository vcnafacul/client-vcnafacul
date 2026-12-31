import { studentCourse } from "@/services/urls";
import fetchWrapper from "@/utils/fetchWrapper";

export async function updateIsFreeInfo(
  idStudentCourse: string,
  isFree: boolean,
  token: string
) {
  const response = await fetchWrapper(`${studentCourse}/update-is-free`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ idStudentCourse, isFree }),
  });

  if (response.status !== 200) {
    throw new Error(`Ops, ocorreu um problema na requisição. Tente novamente!`);
  }
}
