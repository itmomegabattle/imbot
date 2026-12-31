const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "../public/miniapp");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");
const embed = (name, mime) =>
  "data:" + mime + ";base64," + fs.readFileSync(path.join(root, name)).toString("base64");
const css = read("styles.css")
  .replace("/miniapp/druk.woff2", embed("druk.woff2", "font/woff2"))
  .replace("/miniapp/city.svg", embed("city.svg", "image/svg+xml"))
  .replace("/miniapp/mascot.svg", embed("mascot.svg", "image/svg+xml"));
const fixture = fs.readFileSync(path.join(__dirname, "fixture.js"), "utf8");
const html = read("index.html")
  .replace('<link rel="stylesheet" href="/miniapp/styles.css">', () => "<style>" + css + "</style>")
  .replace('  <script src="https://telegram.org/js/telegram-web-app.js"></script>', "")
  .replace(
    '<script src="/miniapp/app.js"></script>',
    () =>
      "<script>const demoFaculties=" +
      JSON.stringify(require("../src/faculties.json")) +
      ";\n" +
      fixture +
      "\n</script><script>\n" +
      read("app.js") +
      "\n</script>",
  );
if (
  !html.includes("data:font/woff2") ||
  !html.includes("window.previewAPI") ||
  html.includes("telegram-web-app.js")
)
  throw Error("Демо собрано не полностью");
fs.writeFileSync(path.join(__dirname, "Megabattle.html"), html);
