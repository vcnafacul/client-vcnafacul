import { AttendancePeriod } from "./attendancePeriod";

export interface AttendanceRecordHistory {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  registeredAt: Date;
  period: AttendancePeriod;
  registeredBy: {
    /** O nome do colaborador, não o da conta (tickets/074). */
    name: string;
  }
}

export interface SimpleAttendanceRecordHistory {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  registeredAt: Date;
  period: AttendancePeriod;
  registeredBy: string;
}
