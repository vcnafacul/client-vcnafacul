import { studentCourse } from "@/services/urls";
import fetchWrapper from "@/utils/fetchWrapper";
import { garantirSucesso } from "./garantirSucesso";

export async function enrollmentCancelled(
  studentId: string,
  reason: string,
  token: string
) {
  const response = await fetchWrapper(`${studentCourse}/enrollment-cancelled`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ studentId, reason }),
  });
  await garantirSucesso(response, "cancelar a matrícula");
}
