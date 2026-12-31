import { studentCourse } from "@/services/urls";
import fetchWrapper from "@/utils/fetchWrapper";

export async function updateSelectEnrolledInfo(
  idStudentCourse: string,
  enrolled: boolean,
  token: string
) {
  const response = await fetchWrapper(`${studentCourse}/update-select-enrolled`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ idStudentCourse, enrolled }),
  });

  if (response.status !== 200) {
    throw new Error(`Ops, ocorreu um problema na requisição. Tente novamente!`);
  }
}
