import { fileURLToPath } from "node:url";
import { createApp } from "./app.ts";

const { PORT = "8787", HOST = "127.0.0.1", DB_PATH, DEV, TRUST_CF } = process.env;
const local = (path: string) => fileURLToPath(new URL(path, import.meta.url));

createApp({
  dbPath: DB_PATH || local("../data/urletters.db"),
  distDir: local("../dist"),
  dev: DEV === "1",
  trustCf: TRUST_CF === "1",
}).listen(Number(PORT), HOST, () => console.log(`UrLetters: http://${HOST}:${PORT}`));
