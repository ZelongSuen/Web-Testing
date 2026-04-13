import { readdir, writeFile, cp, mkdir } from "node:fs/promises";
import { extname, join, relative, basename } from "node:path";

const ROOT = process.cwd();
const PICTURE_DIR = join(ROOT, "Picture example");
const OUT_SITE = join(ROOT, "site", "data", "slides.json");
const OUT_DOCS = join(ROOT, "docs", "data", "slides.json");
const DOCS_PICTURE_DIR = join(ROOT, "docs", "Picture example");

const IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"]);

function looksLikeImage(name) {
  const ext = extname(name).toLowerCase();
  return IMAGE_EXTS.has(ext);
}

function titleFromFilename(name) {
  const base = basename(name, extname(name));
  const cleaned = base
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.length ? cleaned : "活动照片";
}

function defaultDescFromTitle(title) {
  return `这是一段活动说明占位文案：你可以在 slides.json 里为每张照片单独编辑文案，让手机端与网页端都保持美观排版。`;
}

function defaultTime() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

async function main() {
  let names;
  try {
    names = await readdir(PICTURE_DIR, { withFileTypes: true });
  } catch {
    console.error(`找不到目录：${PICTURE_DIR}`);
    console.error("请确认已把图片放入项目根目录的 Picture example 文件夹。");
    process.exit(1);
  }

  const files = names
    .filter((d) => d.isFile())
    .map((d) => d.name)
    .filter(looksLikeImage)
    .sort((a, b) => a.localeCompare(b, "zh-Hans-CN", { numeric: true, sensitivity: "base" }));

  const time = defaultTime();

  const slidesSite = files.map((name) => {
    const title = titleFromFilename(name);
    const srcAbs = join(PICTURE_DIR, name);
    const src = relative(join(ROOT, "site"), srcAbs).split("\\").join("/");
    return {
      src,
      time,
      title,
      desc: defaultDescFromTitle(title),
    };
  });

  await writeFile(OUT_SITE, JSON.stringify(slidesSite, null, 2), "utf8");
  console.log(`已生成 ${slidesSite.length} 条：${OUT_SITE}`);

  await mkdir(join(ROOT, "docs", "data"), { recursive: true });
  await cp(PICTURE_DIR, DOCS_PICTURE_DIR, { recursive: true, force: true });

  const slidesDocs = files.map((name) => {
    const title = titleFromFilename(name);
    const src = `./Picture example/${name}`.replace(/\\/g, "/");
    return {
      src,
      time,
      title,
      desc: defaultDescFromTitle(title),
    };
  });

  await writeFile(OUT_DOCS, JSON.stringify(slidesDocs, null, 2), "utf8");
  console.log(`已同步到 GitHub Pages：${OUT_DOCS}`);
  console.log(`已复制图片到：${DOCS_PICTURE_DIR}`);
  console.log("提示：如需自定义时间/标题/文案，请编辑 site/data/slides.json 或 docs/data/slides.json（或重新运行本脚本）。");
}

main();
