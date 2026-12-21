// Cria o .env.local a partir do .env.example, se ainda não existir. Funciona em Windows, macOS e Linux.
import { copyFileSync, existsSync } from "node:fs";

if (existsSync(".env.local")) {
  console.log(".env.local já existe. Nada a fazer.");
} else {
  copyFileSync(".env.example", ".env.local");
  console.log(".env.local criado com DATA_SOURCE=demo.");
}
