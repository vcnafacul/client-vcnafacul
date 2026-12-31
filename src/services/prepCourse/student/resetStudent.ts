import { studentCourse } from "@/services/urls";
import fetchWrapper from "@/utils/fetchWrapper";
import { garantirSucesso } from "./garantirSucesso";

export async function resetStudent(studentId: string, token: string) {
  const response = await fetchWrapper(`${studentCourse}/reset-student`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ studentId }),
  });
  await garantirSucesso(response, "resetar o estudante");
}
