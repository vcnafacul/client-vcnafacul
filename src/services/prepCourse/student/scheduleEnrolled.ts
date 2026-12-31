import { studentCourse } from "@/services/urls";
import fetchWrapper from "@/utils/fetchWrapper";
import { garantirSucesso } from "./garantirSucesso";

export async function scheduleEnrolled(
  inscriptionId: string,
  data_start: Date,
  data_end: Date,
  token: string
) {
  const response = await fetchWrapper(`${studentCourse}/schedule-enrolled`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ inscriptionId, data_start, data_end }),
  });
  await garantirSucesso(response, "convocar estudantes");
}
