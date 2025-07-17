import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals"),
  {
    rules: {
      // Reglas de calidad de código
      "no-console": "warn", // Advertir sobre console.log en producción
      "no-unused-vars": ["error", { "argsIgnorePattern": "^_" }],
      "prefer-const": "error",
      "no-var": "error",
      
      // Reglas específicas de React
      "react/prop-types": "off", // Desactivar si usas TypeScript
      "react/react-in-jsx-scope": "off", // No necesario en Next.js
      "react/no-unescaped-entities": "warn",
      "react/jsx-key": "error",
      
      // Reglas de Next.js
      "@next/next/no-img-element": "warn",
      "@next/next/no-html-link-for-pages": "error",
      
      // Reglas de hooks
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
      
      // Reglas de importación
      "import/no-unresolved": "off", // Manejado por Next.js
      "import/order": [
        "warn",
        {
          "groups": [
            "builtin",
            "external",
            "internal",
            "parent",
            "sibling",
            "index"
          ],
          "newlines-between": "always"
        }
      ],
      
      // Reglas de seguridad
      "no-eval": "error",
      "no-implied-eval": "error",
      "no-new-func": "error",
      "no-script-url": "error"
    },
    
    // Configuración específica para archivos de API
    overrides: [
      {
        files: ["src/pages/api/**/*.js", "src/controller/**/*.js"],
        rules: {
          "no-console": "off" // Permitir console.log en APIs para debugging
        }
      },
      {
        files: ["**/*.test.js", "**/*.spec.js"],
        rules: {
          "no-console": "off"
        }
      }
    ]
  }
];

export default eslintConfig;
