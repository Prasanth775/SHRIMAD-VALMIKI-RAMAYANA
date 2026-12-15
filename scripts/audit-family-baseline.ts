import { NextRequest } from "next/server";
import { POST as askPost } from "../app/api/ask/route";
import { getVerifiedIncidentLayer } from "../lib/phase2/incident-understanding";

const PROBE_QUESTIONS = [
  { cat: "father_son", q: "My father asked me to give up my inheritance to keep his promise, and I feel torn." },
  { cat: "mother_daughter", q: "My mother is forcing me into a marriage or career I do not want." },
  { cat: "brothers_siblings", q: "My younger brother is angry and wants to fight over an unfair family decision." },
  { cat: "brothers_property", q: "My brothers are fighting bitterly over our late father's property." },
  { cat: "husband_wife", q: "My spouse and I are separated due to circumstances and miss each other deeply." },
  { cat: "husband_wife_trust", q: "My husband doubts my loyalty after listening to malicious rumors from outsiders." },
  { cat: "parents_children", q: "My parents do not understand my values and constantly criticize my choices." },
  { cat: "stepmother_stepchild", q: "My stepmother treats me unfairly and favors her own child for the family inheritance." },
  { cat: "family_sacrifice", q: "I gave up my promotion abroad to take care of my aging parents at home." },
  { cat: "separation_reunion", q: "After years of painful separation from my family, how do I rebuild trust upon reunion?" },
  { cat: "family_loyalty", q: "My brother was unjustly blamed, and I want to stand loyally beside him." },
  { cat: "family_promises", q: "Keeping my late father's solemn promise is causing hardship for my family." },
];

async function main() {
  const incidents = getVerifiedIncidentLayer().filter((i) => !i.isGap);
  const familyIncidents = incidents.filter((i) =>
    /father|mother|brother|sister|wife|husband|spouse|stepmother|kaikeyi|bharata|dasharatha|kausalya|sumitra|lakshmana|sita|rama|son|daughter|family|sibling|exile|chitrakuta|reunion|separation/i.test(
      `${i.actualSituation} ${i.relevantHumanSituation} ${i.backgroundContext}`
    )
  );
  console.log(`Total non-gap incidents: ${incidents.length}, Family-related incidents: ${familyIncidents.length}`);

  for (const p of PROBE_QUESTIONS) {
    const req = new NextRequest("http://localhost:3000/api/ask", {
      method: "POST",
      headers: { "x-forwarded-for": "10.90.0.1", "Content-Type": "application/json" },
      body: JSON.stringify({ question: p.q }),
    });
    const res = await askPost(req);
    const json = await res.json();
    const p3 = json.phase3Answer;
    const top = p3?.relevantIncidents?.[0];
    console.log(
      `[${p.cat}] sit=${p3?.whatSystemUnderstood?.situationType} | people=${JSON.stringify(p3?.whatSystemUnderstood?.peopleInvolved)} | class=${p3?.exactMatchGate?.finalClassification} | inc=${top?.incidentId || "-"} (${top?.exactShlokaRef || "-"}) | ${top?.incidentTitle || ""}`
    );
  }
}

main();
