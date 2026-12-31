import { studentCourse } from "@/services/urls";
import fetchWrapper from "@/utils/fetchWrapper";
import { garantirSucesso } from "./garantirSucesso";

export async function reactiveEnrolled(studentId: string, token: string) {
  const response = await fetchWrapper(`${studentCourse}/active-enrolled`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ studentId }),
  });
  await garantirSucesso(response, "reativar a matrícula");
}
