import { getVerifiedIncidentLayer } from "../lib/phase2/incident-understanding";

const incs = getVerifiedIncidentLayer().filter((i) => !i.isGap);
for (const i of incs) {
  if (
    i.kandaNumber === 2 ||
    /father|mother|brother|sister|wife|husband|spouse|kaikeyi|bharata|dasharatha|kausalya|sumitra|lakshmana|sita|family|sibling|exile|chitrakuta|reunion|separation|rama/i.test(
      `${i.actualSituation} ${i.relevantHumanSituation}`
    )
  ) {
    console.log(
      `${i.incidentId} | ${i.kanda} Sarga ${i.sarga} | ${i.exactShlokaReferences[0]} | sit=${i.relevantHumanSituation} | ${i.actualSituation.slice(0, 85)}`
    );
  }
}
