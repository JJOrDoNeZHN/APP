// Se ejecuta solo, después de "cap sync": mete los iconos alternativos en el proyecto iOS
const fs = require("fs");
const app = "ios/App/App", proj = "ios/App/App.xcodeproj/project.pbxproj";
if (fs.existsSync(proj)) {
  fs.mkdirSync(app + "/public", { recursive: true });
  for (let i = 1; i <= 6; i++) {
    const png = `icono-${i}.png`, dir = `${app}/Assets.xcassets/Icono${i}.appiconset`;
    fs.mkdirSync(dir, { recursive: true });
    fs.copyFileSync(png, `${dir}/${png}`);
    fs.copyFileSync(png, `${app}/public/${png}`);
    fs.writeFileSync(`${dir}/Contents.json`, JSON.stringify({ images: [{ filename: png, idiom: "universal", platform: "ios", size: "1024x1024" }], info: { author: "xcode", version: 1 } }));
  }
  let s = fs.readFileSync(proj, "utf8");
  if (!s.includes("INCLUDE_ALL_APPICON_ASSETS"))
    s = s.replace(/ASSETCATALOG_COMPILER_APPICON_NAME = AppIcon;/g, "$&\n\t\t\t\tASSETCATALOG_COMPILER_INCLUDE_ALL_APPICON_ASSETS = YES;");
  fs.writeFileSync(proj, s);
}
