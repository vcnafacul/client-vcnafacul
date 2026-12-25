export const phoneMask = (value?: string) => {
  // Remove tudo que não for número
  value = value?.replace(/\D/g, "") || "";

  // Aplica a máscara (99) 99999-9999
  if (value.length > 10) {
    value = value.replace(/^(\d{2})(\d{5})(\d{4}).*/, "($1) $2-$3");
  } else if (value.length > 6) {
    // com 6 dígitos ainda não: o hífen no fim voltaria a cada Backspace
    value = value.replace(/^(\d{2})(\d{4})(\d{0,4}).*/, "($1) $2-$3");
  } else if (value.length > 2) {
    value = value.replace(/^(\d{2})(\d{0,5})/, "($1) $2");
  } else {
    value = value.replace(/^(\d*)/, "($1");
  }
  if(value.length === 1) return "";
  return value;
};
