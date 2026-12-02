import StepperCircle, { StepCicle } from "@/components/atoms/stepperCirCle";
import Text from "@/components/atoms/text";
import Button from "@/components/molecules/button";
import {
  DataInscription,
  LegalGuardianDTO,
  StudentInscriptionDTO,
} from "@/dtos/student/studentInscriptionDTO";
import { StatusEnum } from "@/enums/generic/statusEnum";
import { StepsInscriptionStudent } from "@/enums/prepCourse/stepInscriptionStudent";
import { useToastAsync } from "@/hooks/useToastAsync";
import { getInscription } from "@/services/prepCourse/getInscription";
import { getUserInfo } from "@/services/prepCourse/student/getUserInfo";
import { completeInscriptionStudent } from "@/services/prepCourse/student/inscription";
import { useAuthStore } from "@/store/auth";
import PartnerPrepForm from "@/types/partnerPrepForm/partnerPrepForm";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import BaseTemplate from "../../components/templates/baseTemplate";
import "../../styles/graphism.css";
import { SocioeconomicAnswer, stepDescriptions, textoParceria } from "./data";
import { PartnerPrepInscriptionStep0 } from "./steps/partnerPrepInscriptionStep0";
import { PartnerPrepInscriptionStep1 } from "./steps/partnerPrepInscriptionStep1";
import { PartnerPrepInscriptionStep2 } from "./steps/partnerPrepInscriptionStep2";
import { PartnerPrepInscriptionStep3 } from "./steps/partnerPrepInscriptionStep3";
import { PartnerPrepInscriptionStepError } from "./steps/partnerPrepInscriptionStepError";
import { PartnerPrepInscriptionStepForm } from "./steps/partnerPrepInscriptionStepForm";
import { PartnerPrepInscriptionStepLogin } from "./steps/partnerPrepInscriptionStepLogin";
import PartnerPrepInscriptionStepPedingOrRejected from "./steps/partnerPrepInscriptionStepPedingOrRejected";
import { PartnerPrepInscriptionStepRegister } from "./steps/partnerPrepInscriptionStepRegister";
import { PartnerPrepInscriptionStepSucess } from "./steps/partnerPrepInscriptionStepSucess";
import { FlaskConical } from "lucide-react";

export interface StepProps {
  description: string;
}

export interface EachStepProps extends StepProps {
  handleBack?: (
    data?: Partial<StudentInscriptionDTO> | LegalGuardianDTO,
  ) => void;

  updateSocioeconomic?: (data: SocioeconomicAnswer[]) => void;
  currentData?: Partial<StudentInscriptionDTO>;
}

export function PartnerPrepInscription() {
  const {
    data: { token },
  } = useAuthStore();
  const navigate = useNavigate();
  const executeAsync = useToastAsync();
  const [stepCurrently, setStepCurrently] = useState<StepsInscriptionStudent>(
    StepsInscriptionStudent.Blank,
  );
  const [dataStudent, setDataStudent] = useState<StudentInscriptionDTO>(
    {} as StudentInscriptionDTO,
  );
  const [dataInscription, setDataInscription] =
    useState<DataInscription | null>(null);
  const [prepCourse, setPrepCourse] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [alreadyInscribed, setAlreadyInscribed] = useState<boolean>(false);
  const [partnerId, setPartnerId] = useState<string>("");
  const [partnerPrepForm, setPartnerPrepForm] =
    useState<PartnerPrepForm | null>(null);
  const [currentSectionIndex, setCurrentSectionIndex] = useState<number>(0);
  const [allAnswers, setAllAnswers] = useState<Record<string, unknown>>({});

  const { hashInscriptionId } = useParams();

  const sections = partnerPrepForm?.sections ?? [];

  const backStep = (data?: Partial<StudentInscriptionDTO>) => {
    let newData = { ...dataStudent };
    if (data) {
      newData = { ...dataStudent, ...data };
    }
    setDataStudent(newData);
    if (stepCurrently > StepsInscriptionStudent.Presentation) {
      if (
        dataStudent?.birthday &&
        !isMinor(dataStudent?.birthday) &&
        stepCurrently == StepsInscriptionStudent.FormSections
      ) {
        setStepCurrently(StepsInscriptionStudent.Address);
        return;
      }
      setStepCurrently(stepCurrently - 1);
    }
  };

  const updateData = (data: Partial<StudentInscriptionDTO>) => {
    const newData = { ...dataStudent, ...data };
    setDataStudent(newData);
    if (
      newData?.birthday &&
      !isMinor(newData?.birthday) &&
      stepCurrently == StepsInscriptionStudent.Address
    ) {
      setStepCurrently(StepsInscriptionStudent.FormSections);
      setCurrentSectionIndex(0);
      return;
    }
    setStepCurrently(stepCurrently + 1);
  };

  const updateDataGuardian = (data: LegalGuardianDTO) => {
    const getData = data as LegalGuardianDTO;
    setDataStudent({
      ...dataStudent,
      legalGuardian: {
        ...dataStudent.legalGuardian,
        fullName: getData.fullName,
        rg: getData.rg,
        uf: getData.uf,
        cpf: getData.cpf,
        phone: getData.phone,
        family_relationship: getData.family_relationship,
      },
    });
    setStepCurrently(stepCurrently + 1);
    setCurrentSectionIndex(0);
  };

  const buildSocioeconomicAnswers = (
    finalAnswers: Record<string, unknown>,
  ): SocioeconomicAnswer[] => {
    const result: SocioeconomicAnswer[] = [];
    sections.forEach((section) => {
      section.questions.forEach((question) => {
        if (finalAnswers[question._id] !== undefined) {
          result.push({
            questionId: question._id,
            question: question.text,
            answer: finalAnswers[question._id] as
              | string
              | string[]
              | boolean
              | number,
          });
        }
      });
    });
    return result;
  };

  const completeInscription = async (data: SocioeconomicAnswer[]) => {
    await executeAsync({
      action: () =>
        completeInscriptionStudent(
          { ...dataStudent, socioeconomic: data },
          token,
        ),
      loadingMessage: "Finalizando Inscrição...",
      successMessage: "Inscrição finalizada com sucesso!",
      errorMessage: "Erro ao finalizar inscrição",
      onSuccess: () => {
        setStepCurrently(StepsInscriptionStudent.Success);
      },
    });
  };

  const isMinor = (birthday: Date) => {
    const age = calculateAge(new Date(birthday));
    return age < 18;
  };

  const calculateAge = (birthday: Date) => {
    const today = new Date();
    const birthDate = new Date(birthday);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < birthDate.getDate())
    ) {
      age--;
    }

    return age;
  };

  const fixedSteps: StepCicle[] = [
    {
      name: stepDescriptions.step1,
      status:
        stepCurrently < StepsInscriptionStudent.PersonalInformation
          ? "upcoming"
          : stepCurrently == StepsInscriptionStudent.PersonalInformation
            ? "current"
            : "complete",
    },
    {
      name: stepDescriptions.step2,
      status:
        stepCurrently < StepsInscriptionStudent.Address
          ? "upcoming"
          : stepCurrently == StepsInscriptionStudent.Address
            ? "current"
            : "complete",
    },
    {
      name: stepDescriptions.step3,
      status:
        stepCurrently < StepsInscriptionStudent.LegalGuardian
          ? "upcoming"
          : stepCurrently == StepsInscriptionStudent.LegalGuardian
            ? "current"
            : "complete",
    },
  ];

  const sectionSteps: StepCicle[] = sections.map((section, index) => {
    let status: StepCicle["status"] = "upcoming";
    if (stepCurrently > StepsInscriptionStudent.FormSections) {
      status = "complete";
    } else if (stepCurrently === StepsInscriptionStudent.FormSections) {
      if (index < currentSectionIndex) {
        status = "complete";
      } else if (index === currentSectionIndex) {
        status = "current";
      }
    }
    return { name: section.name, status };
  });

  const steps: StepCicle[] = [...fixedSteps, ...sectionSteps];

  const StepCurrently = ({ step }: { step: number }) => {
    switch (step) {
      case StepsInscriptionStudent.PendingOrRejected:
        return (
          <PartnerPrepInscriptionStepPedingOrRejected
            inscription={dataInscription!}
            prepCourseName={prepCourse}
          />
        );
      case StepsInscriptionStudent.RegisterUser:
        return (
          <PartnerPrepInscriptionStepRegister
            inscriptionId={hashInscriptionId as string}
            aoEntrar={() => setStepCurrently(StepsInscriptionStudent.Login)}
          />
        );
      case StepsInscriptionStudent.Login:
        return (
          <PartnerPrepInscriptionStepLogin
            setStepCurrently={() =>
              setStepCurrently(StepsInscriptionStudent.RegisterUser)
            }
          />
        );
      case StepsInscriptionStudent.Error:
        return (
          <PartnerPrepInscriptionStepError
            message={errorMessage}
            alreadyInscribed={alreadyInscribed}
          />
        );
      case StepsInscriptionStudent.Presentation:
        return (
          <PartnerPrepInscriptionStep0
            description={textoParceria}
            start={() =>
              setStepCurrently(StepsInscriptionStudent.PersonalInformation)
            }
            inscription={dataInscription!}
            partnerId={partnerId!}
          />
        );
      case StepsInscriptionStudent.PersonalInformation:
        return (
          <PartnerPrepInscriptionStep1
            description={stepDescriptions.step1}
            currentData={dataStudent}
            handleBack={backStep}
            updateData={updateData}
          />
        );
      case StepsInscriptionStudent.Address:
        return (
          <PartnerPrepInscriptionStep2
            description={stepDescriptions.step2}
            currentData={dataStudent}
            handleBack={backStep}
            updateData={updateData}
          />
        );
      case StepsInscriptionStudent.LegalGuardian:
        return (
          <PartnerPrepInscriptionStep3
            description={stepDescriptions.step3}
            currentData={dataStudent}
            handleBack={backStep}
            updateData={updateDataGuardian}
            isMinor={isMinor(dataStudent.birthday)}
          />
        );
      case StepsInscriptionStudent.FormSections: {
        if (!partnerPrepForm || sections.length === 0) return <></>;
        const section = sections[currentSectionIndex];
        const isLastSection = currentSectionIndex === sections.length - 1;
        return (
          <PartnerPrepInscriptionStepForm
            section={section}
            allAnswers={allAnswers}
            isLastSection={isLastSection}
            isFirstSection={currentSectionIndex === 0}
            onAdvance={(sectionAnswers) => {
              const merged = { ...allAnswers, ...sectionAnswers };
              setAllAnswers(merged);
              if (isLastSection) {
                completeInscription(buildSocioeconomicAnswers(merged));
              } else {
                setCurrentSectionIndex((i) => i + 1);
              }
            }}
            onBack={() => {
              if (currentSectionIndex > 0) {
                setCurrentSectionIndex((i) => i - 1);
              } else {
                backStep();
              }
            }}
          />
        );
      }
      case StepsInscriptionStudent.Success:
        return <PartnerPrepInscriptionStepSucess />;
      default:
        return <Button onClick={() => backStep()}>Voltar</Button>;
    }
  };

  useEffect(() => {
    const element = document.getElementById("header");
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [stepCurrently, currentSectionIndex]);

  useEffect(() => {
    if (!token) {
      setStepCurrently(StepsInscriptionStudent.RegisterUser);
    } else {
      if (!hashInscriptionId) navigate("/");
      getInscription(hashInscriptionId as string, token)
        .then((res) => {
          setPartnerId(res.prepCourseId);
          setDataStudent({
            ...dataStudent,
            inscriptionId: hashInscriptionId as string,
          });
          setDataInscription(res.inscription);
          setPartnerPrepForm(res.partnerPrepForm);
          setPrepCourse(
            res.prepCourseName.toUpperCase().includes("CURSINHO")
              ? res.prepCourseName
              : `Cursinho ${res.prepCourseName}`,
          );
          if (res.inscription.status !== StatusEnum.Approved) {
            setStepCurrently(StepsInscriptionStudent.PendingOrRejected);
          }
        })
        .catch((res) => {
          setStepCurrently(StepsInscriptionStudent.Error);
          setErrorMessage(res.message);
        });
    }
  }, []);

  useEffect(() => {
    if (dataInscription && dataInscription.status === StatusEnum.Approved) {
      getUserInfo(hashInscriptionId as string, token)
        .then((res) => {
          setDataStudent({
            ...dataStudent,
            inscriptionId: hashInscriptionId as string,
            firstName: res.firstName,
            lastName: res.lastName,
            socialName: res.socialName,
            whatsapp: res.phone,
            birthday: new Date(res.birthday),
            userId: res.id,
            street: res.street || "",
            number: res.number || 0,
            complement: res.complement || "",
            neighborhood: res.neighborhood || "",
            postalCode: res.postalCode || "",
            city: res.city,
            state: res.state,
            email: res.email,
          });
          setStepCurrently(StepsInscriptionStudent.Presentation);
        })
        .catch((res) => {
          // 409 = "Você já realizou a inscrição neste Processo Seletivo."
          setAlreadyInscribed(res?.statusCode === 409);
          setStepCurrently(StepsInscriptionStudent.Error);
          setErrorMessage(res.message);
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataInscription]);

  if (stepCurrently === StepsInscriptionStudent.Blank) return <></>;

  return (
    <div className="w-full">
      <BaseTemplate
        solid
        className="overflow-y-auto min-h-screen overflow-x-hidden relative"
      >
        {stepCurrently < StepsInscriptionStudent.Error ? (
          <StepCurrently step={stepCurrently} />
        ) : (
          <div className="flex flex-col justify-center items-center py-8 gap-8">
            <StepperCircle steps={steps} />
            <Text
              className="text-center"
              size="secondary"
            >{`Formulário de Inscrição ${prepCourse}`}</Text>
            {dataInscription?.isTest && (
              <div className="w-11/12 max-w-6xl p-3 md:p-4 bg-amber-50 border-l-4 border-amber-500 rounded-md">
                <div className="flex items-start gap-3">
                  <FlaskConical className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <p className="text-sm md:text-base font-medium">
                    Este processo seletivo está marcado como{" "}
                    <strong>teste</strong> e não deve ser considerado válido
                    para uso real.
                  </p>
                </div>
              </div>
            )}
            <div
              className={`w-11/12 ${
                stepCurrently === StepsInscriptionStudent.Presentation
                  ? "max-w-6xl"
                  : "sm:w-[500px]"
              }`}
            >
              <StepCurrently step={stepCurrently} />
            </div>
          </div>
        )}
      </BaseTemplate>
    </div>
  );
}
