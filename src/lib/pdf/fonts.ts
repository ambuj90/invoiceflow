import path from "node:path";
import { Font } from "@react-pdf/renderer";
import type { FontKey } from "@/lib/templates";

/**
 * DejaVu fonts (free licence, see public/fonts/DEJAVU-LICENSE.txt) are used
 * because they cover ₹, €, £ and other symbols the PDF base-14 fonts lack.
 */
export const PDF_FONTS: Record<FontKey, string> = { sans: "IFSans", serif: "IFSerif", mono: "IFMono" };

let registered = false;

export function registerPdfFonts() {
  if (registered) return;
  const dir = path.join(process.cwd(), "public", "fonts");
  const files: Record<string, [string, string]> = {
    IFSans: ["DejaVuSans.ttf", "DejaVuSans-Bold.ttf"],
    IFSerif: ["DejaVuSerif.ttf", "DejaVuSerif-Bold.ttf"],
    IFMono: ["DejaVuSansMono.ttf", "DejaVuSansMono-Bold.ttf"],
  };
  for (const [family, [regular, bold]] of Object.entries(files)) {
    Font.register({
      family,
      fonts: [
        { src: path.join(dir, regular), fontWeight: 400 },
        { src: path.join(dir, bold), fontWeight: 700 },
      ],
    });
  }
  // Don't hyphenate words; wrap long strings (emails, URLs) instead.
  Font.registerHyphenationCallback((word) => [word]);
  registered = true;
}
