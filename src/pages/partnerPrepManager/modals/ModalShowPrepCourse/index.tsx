import { Dialog, DialogBody, DialogContent } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ModalPrepCoursePrincipal,
  ModalPrincipalProps,
} from "./modalPrepCoursePrincipal";

interface ModalShowPrepCourseProps extends ModalPrincipalProps {
  isOpen: boolean;
}

export const ModalShowPrepCourse = ({
  isOpen,
  handleClose,
  prepCourse,
  onChanged,
}: ModalShowPrepCourseProps) => {
  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && handleClose?.()}>
      {/* R32: o formulário de edição perde o digitado num clique fora. */}
      <DialogContent
        size="lg"
        aria-describedby={undefined}
        onInteractOutside={(e) => e.preventDefault()}
      >
        {/* Sem o DialogBody nada rola, e em tela baixa o fim do formulário some. */}
        <DialogBody>
          <Tabs defaultValue="principal">
            <TabsList>
              <TabsTrigger value="principal">Principal</TabsTrigger>
            </TabsList>
            <TabsContent value="principal">
              <ModalPrepCoursePrincipal
                prepCourse={prepCourse}
                onChanged={onChanged}
              />
            </TabsContent>
          </Tabs>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
};
