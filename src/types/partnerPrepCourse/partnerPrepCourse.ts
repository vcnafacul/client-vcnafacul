export interface PartnerPrepCourse {
  id: string;
  geo: {
    id: string;
    name: string;
    category: string;
    street: string;
    number: string;
    complement: string;
    neighborhood: string;
    city: string;
    state: string;
    phone: string;
  };
  /** `null`: cursinho sem representante (tickets/075 01). */
  representative: {
    id: string;
    name: string;
    email: string;
    phone: string;
  } | null;
  logo: string;
  agreement: string;
  thumbnail: string;
  numberStudents: number;
  numberMembers: number;
  createdAt: string;
  updatedAt: string;
}
