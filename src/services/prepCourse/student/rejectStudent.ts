import { studentCourse } from "@/services/urls";
import fetchWrapper from "@/utils/fetchWrapper";
import { garantirSucesso } from "./garantirSucesso";

export async function rejectStudent(studentId: string, reason: string, token: string) {
  const response = await fetchWrapper(`${studentCourse}/reject-student`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ studentId, reason }),
  });
  await garantirSucesso(response, "indeferir a matrícula");
}
