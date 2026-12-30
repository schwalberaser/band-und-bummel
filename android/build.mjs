import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const buildDir = path.join(here, "build");
const outDir = path.join(root, "release");
const keystoreDir = path.join(here, "keystore");
const isWindows = process.platform === "win32";
const keystorePath = process.env.ANDROID_KEYSTORE_PATH
  ? path.resolve(process.env.ANDROID_KEYSTORE_PATH)
  : path.join(keystoreDir, "band-und-bummel-release.jks");

function fail(message) {
  console.error(`FEHLER: ${message}`);
  process.exit(1);
}

function parseVersionCode(raw) {
  const value = Number.parseInt(String(raw), 10);
  if (!Number.isInteger(value) || value < 1) {
    fail(`Ungültiger ANDROID_VERSION_CODE: ${raw}`);
  }
  return value;
}

function readKeyPassword() {
  if (process.env.ANDROID_KEY_PASSWORD) return process.env.ANDROID_KEY_PASSWORD;
  const passwordFile = path.join(keystoreDir, "release-password.txt");
  if (fs.existsSync(passwordFile)) {
    const value = fs.readFileSync(passwordFile, "utf8").trim();
    if (value) return value;
  }
  return null;
}

const VERSION_NAME = process.env.ANDROID_VERSION_NAME || "1.0.2";
if (!/^\d+\.\d+\.\d+(?:[-+][A-Za-z0-9.-]+)?$/.test(VERSION_NAME)) {
  fail(`Ungültiger ANDROID_VERSION_NAME: ${VERSION_NAME}`);
}
const VERSION_CODE = parseVersionCode(process.env.ANDROID_VERSION_CODE || "10002");
const VARIANT = String(process.env.ANDROID_VARIANT || "mobile").toLowerCase();
if (VARIANT !== "mobile" && VARIANT !== "tv") {
  fail(`Unbekannte ANDROID_VARIANT: ${VARIANT} (erlaubt: mobile, tv)`);
}
const IS_TV = VARIANT === "tv";
const MANIFEST_FILE = IS_TV ? "AndroidManifest-tv.xml" : "AndroidManifest.xml";
const MIN_SDK = 24;
const TARGET_SDK = 34;
const KEY_ALIAS = process.env.ANDROID_KEY_ALIAS || "bandundbummel";
const KEY_PASS = readKeyPassword();
if (!KEY_PASS) {
  fail(
    "Keystore-Passwort fehlt (ANDROID_KEY_PASSWORD setzen oder android/keystore/release-password.txt anlegen)."
  );
}
const OUTPUT_APK = path.join(
  outDir,
  `band-und-bummel-android${IS_TV ? "-tv" : ""}-${VERSION_NAME}.apk`
);

function quote(value) {
  return `"${String(value).replace(/"/g, '\\"')}"`;
}

function run(command, args, options = {}) {
  const line = [command, ...args].map(quote).join(" ");
  const result = spawnSync(line, {
    cwd: options.cwd ?? here,
    env: options.env ?? process.env,
    shell: true,
    stdio: "inherit",
  });
  if (result.status !== 0) {
    fail(`Befehl fehlgeschlagen (Exit ${result.status}): ${line}`);
  }
}

function firstExisting(candidates, check) {
  for (const candidate of candidates) {
    if (!candidate) continue;
    if (check(candidate)) return candidate;
  }
  return null;
}

function findJavaHome() {
  const localAppData = process.env.LOCALAPPDATA ?? "";
  const javaBinary = isWindows ? "java.exe" : "java";
  const candidates = [
    process.env.JAVA_HOME,
    "/usr/lib/jvm/default-java",
    "/Library/Java/JavaVirtualMachines",
    "D:/Android Studio/jbr",
    "C:/Program Files/Android/Android Studio/jbr",
    path.join(localAppData, "Programs", "Android Studio", "jbr"),
    "C:/Program Files/Java",
  ];
  for (const candidate of candidates) {
    if (!candidate) continue;
    const base = fs.existsSync(path.join(candidate, "bin", javaBinary))
      ? candidate
      : fs.existsSync(candidate)
        ? fs
            .readdirSync(candidate)
            .map((entry) => path.join(candidate, entry))
            .find((entry) => fs.existsSync(path.join(entry, "bin", javaBinary)))
        : null;
    if (base) {
      return path.resolve(base);
    }
  }
  return null;
}

function findSdk() {
  const localAppData = process.env.LOCALAPPDATA ?? "";
  const candidates = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    path.join(localAppData, "Android", "Sdk"),
    "D:/Android/Sdk",
    "C:/Android/Sdk",
  ].filter(Boolean);
  return (
    candidates.find(
      (candidate) =>
        fs.existsSync(path.join(candidate, "platforms")) &&
        fs.existsSync(path.join(candidate, "build-tools"))
    ) ?? null
  );
}

function compareVersions(a, b) {
  const pa = a.split(/[.-]/).map((n) => Number.parseInt(n, 10) || 0);
  const pb = b.split(/[.-]/).map((n) => Number.parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

const javaHome = findJavaHome();
if (!javaHome) fail("Kein JDK gefunden (JAVA_HOME setzen oder Android Studio JBR installieren).");
const sdkDir = findSdk();
if (!sdkDir) fail("Android SDK nicht gefunden (ANDROID_HOME setzen).");

const platformDir = fs
  .readdirSync(path.join(sdkDir, "platforms"))
  .map((name) => path.join(sdkDir, "platforms", name))
  .filter((dir) => fs.existsSync(path.join(dir, "android.jar")))
  .sort((a, b) => compareVersions(path.basename(b), path.basename(a)))[0];
if (!platformDir) fail("Keine Android-Plattform (android.jar) im SDK gefunden.");
const androidJar = path.join(platformDir, "android.jar");

const aapt2Name = isWindows ? "aapt2.exe" : "aapt2";
const buildToolsDir = fs
  .readdirSync(path.join(sdkDir, "build-tools"))
  .map((name) => path.join(sdkDir, "build-tools", name))
  .filter((dir) => fs.existsSync(path.join(dir, aapt2Name)))
  .sort((a, b) => compareVersions(path.basename(b), path.basename(a)))[0];
if (!buildToolsDir) fail(`Keine Android build-tools (${aapt2Name}) im SDK gefunden.`);

const buildTool = (windowsName, unixName) =>
  path.join(buildToolsDir, isWindows ? windowsName : unixName);
const aapt2 = buildTool("aapt2.exe", "aapt2");
const aapt = buildTool("aapt.exe", "aapt");
const d8 = buildTool("d8.bat", "d8");
const zipalign = buildTool("zipalign.exe", "zipalign");
const apksigner = buildTool("apksigner.bat", "apksigner");
const javaBin = path.join(javaHome, "bin");
const javaExe = path.join(javaBin, isWindows ? "java.exe" : "java");
const javacExe = path.join(javaBin, isWindows ? "javac.exe" : "javac");
const jarExe = path.join(javaBin, isWindows ? "jar.exe" : "jar");
const keytoolExe = path.join(javaBin, isWindows ? "keytool.exe" : "keytool");

const env = {
  ...process.env,
  JAVA_HOME: javaHome,
  PATH: `${javaBin}${path.delimiter}${process.env.PATH ?? ""}`,
};

fs.rmSync(buildDir, { recursive: true, force: true });
fs.mkdirSync(buildDir, { recursive: true });
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(keystoreDir, { recursive: true });

console.log(`Variante:   ${VARIANT}`);
console.log(`Manifest:   ${MANIFEST_FILE}`);
console.log(`JDK:        ${javaHome}`);
console.log(`SDK:        ${sdkDir}`);
console.log(`Plattform:  ${path.basename(platformDir)}`);
console.log(`BuildTools: ${path.basename(buildToolsDir)}`);

const resZip = path.join(buildDir, "res.zip");
run(aapt2, ["compile", "--dir", "res", "-o", resZip], { cwd: here });

const genDir = path.join(buildDir, "gen");
const baseApk = path.join(buildDir, "base.apk");
run(
  aapt2,
  [
    "link",
    "-o",
    baseApk,
    "-I",
    androidJar,
    "--manifest",
    MANIFEST_FILE,
    "-A",
    "assets",
    "--java",
    genDir,
    "--min-sdk-version",
    String(MIN_SDK),
    "--target-sdk-version",
    String(TARGET_SDK),
    "--version-code",
    String(VERSION_CODE),
    "--version-name",
    VERSION_NAME,
    "--auto-add-overlay",
    resZip,
  ],
  { cwd: here }
);

function collectJava(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...collectJava(full));
    else if (entry.name.endsWith(".java")) files.push(full);
  }
  return files;
}

const javaFiles = [...collectJava(path.join(here, "src")), ...collectJava(genDir)];
const classesDir = path.join(buildDir, "classes");
fs.mkdirSync(classesDir, { recursive: true });
run(
  javacExe,
  ["--release", "8", "-encoding", "UTF-8", "-cp", androidJar, "-d", classesDir, ...javaFiles],
  { env }
);

const classesJar = path.join(buildDir, "classes.jar");
run(jarExe, ["--create", "--file", classesJar, "-C", classesDir, "."], { env });

const dexDir = path.join(buildDir, "dex");
fs.mkdirSync(dexDir, { recursive: true });
run(
  d8,
  ["--release", "--lib", androidJar, "--min-api", String(MIN_SDK), "--output", dexDir, classesJar],
  { cwd: here, env }
);
if (!fs.existsSync(path.join(dexDir, "classes.dex"))) fail("d8 hat keine classes.dex erzeugt.");

run(aapt, ["add", baseApk, "classes.dex"], { cwd: dexDir });

const alignedApk = path.join(buildDir, "aligned.apk");
run(zipalign, ["-f", "4", baseApk, alignedApk], { env });

if (!fs.existsSync(keystorePath)) {
  console.log("Erzeuge selbstsignierten Release-Schlüssel ...");
  run(
    keytoolExe,
    [
      "-genkeypair",
      "-keystore",
      keystorePath,
      "-storepass",
      KEY_PASS,
      "-keypass",
      KEY_PASS,
      "-alias",
      KEY_ALIAS,
      "-keyalg",
      "RSA",
      "-keysize",
      "2048",
      "-validity",
      "10000",
      "-dname",
      "CN=Band und Bummel, OU=Android, O=Band und Bummel, C=DE",
    ],
    { env }
  );
}

fs.rmSync(OUTPUT_APK, { force: true });
run(
  apksigner,
  [
    "sign",
    "--ks",
    keystorePath,
    "--ks-key-alias",
    KEY_ALIAS,
    "--ks-pass",
    `pass:${KEY_PASS}`,
    "--key-pass",
    `pass:${KEY_PASS}`,
    "--min-sdk-version",
    String(MIN_SDK),
    "--out",
    OUTPUT_APK,
    alignedApk,
  ],
  { cwd: here, env }
);
run(apksigner, ["verify", "--verbose", "--print-certs", OUTPUT_APK], { env });

const sha256 = crypto.createHash("sha256").update(fs.readFileSync(OUTPUT_APK)).digest("hex");
const sizeMb = (fs.statSync(OUTPUT_APK).size / (1024 * 1024)).toFixed(2);
console.log(`\nAPK erstellt: ${OUTPUT_APK}`);
console.log(`Größe: ${sizeMb} MB`);
console.log(`SHA-256: ${sha256}`);
