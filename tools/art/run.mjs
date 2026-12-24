// Opens a page in a headless browser and writes the files it sends back.
// The page reads GET /jobs, posts to /save/<name> and /fail/<name>, then to /end.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";

// a page that fails to start must end the run, not leave it waiting
const guard = `<!doctype html><script>
onerror = async (message) => { await fetch("/fail/page", { method: "POST", body: String(message) }); fetch("/end", { method: "POST" }); };
</script>`;

export function run(page, jobs, known, out) {
  const profile = mkdtempSync(join(tmpdir(), "covers-"));
  let browser, failed = 0;
  const server = createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = Buffer.concat(chunks), name = req.url.slice(6);
    if (req.url === "/") return res.setHeader("Content-Type", "text/html; charset=utf-8").end(guard + page);
    if (req.url === "/jobs") return res.end(JSON.stringify(jobs));
    if (req.url === "/brush.js") return res.setHeader("Content-Type", "text/javascript").end(readFileSync(new URL("brush.js", import.meta.url)));
    if (req.url.startsWith("/save/") && known.has(name)) { writeFileSync(new URL(name, out), body); if (!name.includes("/")) console.log(name); }
    if (req.url.startsWith("/fail/")) { failed++; console.error(name, String(body)); }
    res.end();
    if (req.url === "/end") { browser.kill(); server.close(); }
  });
  server.listen(0, "127.0.0.1", () => {
    const path = [process.env.BROWSER, "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find((p) => p && existsSync(p));
    if (!path) throw new Error("Edge or Chrome not found: set BROWSER");
    browser = spawn(path, ["--headless=new", "--disable-gpu", "--no-first-run", `--user-data-dir=${profile}`, `http://127.0.0.1:${server.address().port}/`], { stdio: "ignore" });
    browser.on("exit", () => { try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {} process.exitCode = failed ? 1 : 0; });
  });
}
