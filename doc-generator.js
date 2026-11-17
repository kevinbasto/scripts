#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';

const DEFAULT_MODEL = 'qwen2.5-coder:7b';
const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434/api/chat';
const NUM_CTX = Number(process.env.OLLAMA_NUM_CTX || 8192);

const SYSTEM_PROMPT = `You are a technical documentation writer for software scripts and utilities.
Given a source file, write clear, accurate, concise Markdown documentation in Spanish.

Include:
1. **Propósito:** qué hace el archivo y en qué contexto se usa.
2. **Funciones / Clases / Flujo principal:** qué hace cada parte relevante, sus parámetros y valores de retorno.
3. **Uso / Ejemplos:** cómo invocarlo o integrarlo según lo que se vea en el código.
4. **Notas y edge cases:** dependencias, variables de entorno, limitaciones o detalles importantes.

Rules:
- Document ONLY what is present in the provided code. Do not invent APIs, flags, or behaviors that do not exist.
- Keep formatting clean and scannable with Markdown headings, code blocks, and bullet points.
- Respond ONLY with Markdown documentation (no preamble or conversational filler).`;

function parseArgs(argv) {
  const args = argv.slice(2);
  let dryRun = false;
  let force = false;
  let model = process.env.OLLAMA_MODEL || DEFAULT_MODEL;
  let baseDir = path.resolve('.');

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--force') {
      force = true;
    } else if (arg === '--model' && args[i + 1]) {
      model = args[++i];
    } else if (arg.startsWith('--model=')) {
      model = arg.split('=')[1];
    } else if (!arg.startsWith('-')) {
      baseDir = path.resolve(arg);
    }
  }

  return { dryRun, force, model, baseDir };
}

async function walkFiles(dir) {
  const files = [];
  const stat = await fs.stat(dir).catch(() => null);
  if (!stat || !stat.isDirectory()) return files;

  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walkFiles(fullPath)));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }
  return files.sort();
}

function getDocOutputPath(srcFile, srcRoot, docsRoot) {
  const relPath = path.relative(srcRoot, srcFile);
  const parsed = path.parse(relPath);
  const docRel = path.join(parsed.dir, `${parsed.name}.md`);
  return path.join(docsRoot, docRel);
}

async function fileExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function generateDocsWithOllama(filePath, content, model) {
  const ext = path.extname(filePath).slice(1) || 'text';
  const userMessage = `Archivo: ${path.basename(filePath)}\n\n\`\`\`${ext}\n${content}\n\`\`\``;

  const res = await fetch(OLLAMA_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      stream: false,
      options: {
        temperature: 0.1,
        num_ctx: NUM_CTX,
      },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userMessage },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Ollama HTTP ${res.status}: ${errText}`);
  }

  const data = await res.json();
  const markdown = data?.message?.content?.trim();
  if (!markdown) {
    throw new Error('Respuesta vacía de Ollama');
  }

  return `${markdown}\n`;
}

async function main() {
  const { dryRun, force, model, baseDir } = parseArgs(process.argv);
  const srcRoot = path.join(baseDir, 'src');
  const docsRoot = path.join(baseDir, 'docs');

  const srcStat = await fs.stat(srcRoot).catch(() => null);
  if (!srcStat || !srcStat.isDirectory()) {
    console.error(`No existe el directorio de origen: ${srcRoot}`);
    process.exitCode = 1;
    return;
  }

  console.log(`Modelo: ${model} | num_ctx: ${NUM_CTX} | dry-run: ${dryRun} | force: ${force}`);
  console.log(`Origen: ${path.relative(process.cwd(), srcRoot)} -> Destino: ${path.relative(process.cwd(), docsRoot)}\n`);

  const sourceFiles = await walkFiles(srcRoot);
  if (sourceFiles.length === 0) {
    console.log('No hay archivos en src para documentar.');
    return;
  }

  for (const srcFile of sourceFiles) {
    const docFile = getDocOutputPath(srcFile, srcRoot, docsRoot);
    const relSrc = path.relative(process.cwd(), srcFile);
    const relDoc = path.relative(process.cwd(), docFile);

    const alreadyDocumented = await fileExists(docFile);
    if (alreadyDocumented && !force) {
      console.log(`[skip] ${relSrc} (ya existe ${relDoc})`);
      continue;
    }

    try {
      const codeContent = await fs.readFile(srcFile, 'utf8');
      if (dryRun) {
        console.log(`[dry-run] Documentaría ${relSrc} -> ${relDoc}`);
        continue;
      }

      console.log(`[gen] ${relSrc} -> ${relDoc}...`);
      const docMarkdown = await generateDocsWithOllama(srcFile, codeContent, model);

      await fs.mkdir(path.dirname(docFile), { recursive: true });
      await fs.writeFile(docFile, docMarkdown, 'utf8');
      console.log(`[ok] Guardado ${relDoc}`);
    } catch (err) {
      console.error(`[error] ${relSrc}: ${err.message}`);
    }
  }
}

main();
