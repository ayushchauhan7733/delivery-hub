// After the build: give every page its own index.html, with its own title and description,
// so links and page refreshes work on GitHub Pages and search engines see each page.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const dist = "dist", base = readFileSync(`${dist}/index.html`, "utf8");
const registry = readFileSync("src/tools/registry.ts", "utf8");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const pages = [
  ["command-center", "Command Center", "The whole project on one screen: health, attention items, budget, risks, workload and sprint."],
  ["copilot", "PM Copilot", "Corrective actions, risk explanations, report drafts and user story checks, worked out from your project."],
  ["templates", "Templates", "Free project management templates: charter, risk register, RAID log, RACI, status report and more."],
  ["learn", "Learning Hub", "Project management concepts in plain English, with examples and common mistakes."],
  ["about", "About", "About Delivery Hub: how it works, changelog, roadmap and how to contribute."],
];
for (const m of registry.matchAll(/\{ id: "([a-z]+)", name: "([^"]+)", category: "[a-z]+", icon: \w+, question: "([^"]+)"/g)) pages.push([`tools/${m[1]}`, m[2], m[3]]);
for (const m of registry.matchAll(/\{ id: "([a-z]+)", name: "([^"]+)", blurb: "([^"]+)" \}/g)) pages.push([`category/${m[1]}`, m[2], m[3]]);
const page = (title, description) => base
  .replace(/<title>.*?<\/title>/, `<title>${esc(title)} | Delivery Hub</title>`)
  .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(description)}">`)
  .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(title)} | Delivery Hub">`);
for (const [path, title, description] of pages) { mkdirSync(`${dist}/${path}`, { recursive: true }); writeFileSync(`${dist}/${path}/index.html`, page(title, description)); }
writeFileSync(`${dist}/404.html`, page("Page not found", "This page isn't here."));
const urls = ["", ...pages.map(([p]) => p + "/")].map((p) => `  <url><loc>https://ayushchauhan7733.github.io/delivery-hub/${p}</loc></url>`).join("\n");
writeFileSync(`${dist}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
writeFileSync(`${dist}/robots.txt`, "User-agent: *\nAllow: /\nSitemap: https://ayushchauhan7733.github.io/delivery-hub/sitemap.xml\n");
writeFileSync(`${dist}/.nojekyll`, "");
console.log(`pages: wrote ${pages.length} page entries, 404.html and sitemap.xml`);
