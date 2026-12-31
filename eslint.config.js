import js from "@eslint/js";
import globals from "globals";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", "storybook-static", "coverage", ".superpowers"] },
  {
    files: ["**/*.{ts,tsx}"],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: { ecmaVersion: 2020, globals: globals.browser },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
      "jsx-a11y": jsxA11y,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...jsxA11y.flatConfigs.recommended.rules,
      // Convenção do repo: prefixo `_` marca parâmetro/variável intencionalmente não usado (tickets/059).
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      // `role="list"` em ul/ol é intencional: com `list-style: none` (preflight do Tailwind) o Safari/VoiceOver
      // deixa de anunciar a lista sem ele.
      "jsx-a11y/no-redundant-roles": ["error", { ul: ["list"], ol: ["list"] }],
      // `<label>` envolvendo `input` + texto em `div > span` passa de 2 níveis de profundidade (padrão da regra).
      "jsx-a11y/label-has-associated-control": ["error", { depth: 3 }],
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
    },
  },
  {
    // Padrão shadcn: o componente e o `cva` das suas variantes (e hooks do contexto) vivem no mesmo
    // arquivo. Só afeta o fast refresh em dev, não o build.
    files: ["src/components/ui/**/*.{ts,tsx}"],
    rules: { "react-refresh/only-export-components": "off" },
  },
  {
    // `fetch` direto não renova a sessão: depois de 15 min parado, a tela falha (tickets/095).
    files: ["src/services/**/*.ts"],
    ignores: [
      "src/services/**/*.test.ts",
      // São a própria sessão (entrar, renovar, sair) ou usam token de e-mail
      "src/services/auth/**",
      // Públicos, sem token
      "src/services/geolocation/{createGeolocation,fetchAddressByCep,getCepByLatAndLon}.ts",
      "src/services/news/getNewsAssetImage.ts",
      "src/services/prepCourse/collaborator/get-photo.ts",
      "src/services/prepCourse/student/registerUserFlowStudent.ts",
      // Remove o aparelho ao sair: a sessão está acabando
      "src/services/push/api.ts",
    ],
    rules: {
      "no-restricted-globals": [
        "error",
        { name: "fetch", message: "Use o fetchWrapper: ele renova a sessão vencida." },
      ],
    },
  },
);
