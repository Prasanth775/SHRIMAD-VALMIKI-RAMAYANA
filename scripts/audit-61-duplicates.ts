import fs from "fs";
import path from "path";

const KANDA_FILES = [
  { number: 1, name: "Bala Kanda", file: "1_balakanda.json" },
  { number: 2, name: "Ayodhya Kanda", file: "2_ayodhyakanda.json" },
  { number: 3, name: "Aranya Kanda", file: "3_aranyakanda.json" },
  { number: 4, name: "Kishkindha Kanda", file: "4_kishkindhakanda.json" },
  { number: 5, name: "Sundara Kanda", file: "5_sundarakanda.json" },
  { number: 6, name: "Yuddha Kanda", file: "6_yudhhakanda.json" },
  { number: 7, name: "Uttara Kanda", file: "7_uttarakanda.json" },
];

function main() {
  const dir = path.join(process.cwd(), "data", "ValmikiRamayana");
  const duplicates: any[] = [];
  let exactTextMatch = 0;
  let differentText = 0;

  for (const kf of KANDA_FILES) {
    const rows = JSON.parse(fs.readFileSync(path.join(dir, kf.file), "utf8")) as any[];
    const seen = new Map<string, { index: number; text: string }>();
    rows.forEach((row, idx) => {
      const sarg = String(row?.sarg ?? "").trim();
      const shloka = String(row?.shloka ?? "").trim();
      const text = String(row?.text ?? "").trim();
      const key = `${sarg}:${shloka}`;
      if (seen.has(key)) {
        const first = seen.get(key)!;
        const sameText = first.text === text;
        if (sameText) exactTextMatch++;
        else differentText++;
        duplicates.push({
          kanda: kf.name,
          file: kf.file,
          key,
          firstIndex: first.index,
          dupIndex: idx,
          sameText,
          firstTextPreview: first.text.slice(0, 60),
          dupTextPreview: text.slice(0, 60),
        });
      } else {
        seen.set(key, { index: idx, text });
      }
    });
  }

  const out = {
    totalDuplicates: duplicates.length,
    exactTextMatch,
    differentText,
    byFile: duplicates.reduce((acc: Record<string, number>, d) => {
      acc[d.file] = (acc[d.file] || 0) + 1;
      return acc;
    }, {}),
    sample: duplicates.slice(0, 15),
    differentTextCases: duplicates.filter((d) => !d.sameText),
  };
  fs.writeFileSync(
    path.join(process.cwd(), "reports", "duplicate_keys_audit.json"),
    JSON.stringify(out, null, 2),
    "utf8"
  );
  console.log(JSON.stringify(out, null, 2));
}

main();
