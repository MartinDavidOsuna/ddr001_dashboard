import { describe, expect, it } from "vitest";
import { assertContract } from "./cabinets.contract";
import type { CabinetAdminDossier } from "./cabinets.generated";
import {
  checklistGroups,
  photoGroups,
  photoRelations,
  subjectAnchor,
} from "./cabinets.dossier";
import fixture from "../../../tests/fixtures/cabinets.json";
const dossier = assertContract<CabinetAdminDossier>(
  "CabinetAdminDossier",
  fixture.dossier,
);
describe("Dossier adapters preserve frozen information", () => {
  it("groups frozen questions in contract order, without current-policy reconstruction", () => {
    const groups = checklistGroups(dossier);
    expect(groups.map((g) => g.name)).toEqual(["anchoring", "function"]);
    expect(groups.flatMap((g) => g.questions)).toEqual(
      dossier.installation.checklist,
    );
  });
  it("keeps shared photography as one file with several piece references", () => {
    expect(
      photoGroups([...dossier.photos, ...dossier.photos])[0]!.items,
    ).toHaveLength(1);
    expect(photoRelations(dossier.photos[0]!, dossier)).toHaveLength(2);
    expect(photoRelations(dossier.photos[0]!, dossier)[0]!.name).toContain(
      "Medidor electromagnético",
    );
  });
  it("keeps additional evidence in its own group without historical relations", () => {
    const additional = {
      ...dossier.photos[0]!,
      photoId: "833497e0-1b77-4f91-99b2-098973858345",
      context: "additional",
      relations: [],
      metadata: {
        ...dossier.photos[0]!.metadata,
        comment: "Comentario ficticio",
      },
    };
    const before = JSON.stringify(dossier);
    expect(
      photoGroups([...dossier.photos, additional]).find(
        (g) => g.context === "additional",
      )?.items,
    ).toEqual([additional]);
    expect(photoRelations(additional, dossier)).toEqual([]);
    expect(JSON.stringify(dossier)).toBe(before);
  });
  it("links pendings directly to the appropriate section", () => {
    expect(subjectAnchor("CI003", dossier)).toBe("#question-CI003");
    expect(subjectAnchor("A3.r1.u1", dossier)).toBe("#piece-A3.r1.u1");
    expect(subjectAnchor("registration", dossier)).toBe("#registration");
    expect(subjectAnchor("final_review", dossier)).toBe("#final-review");
  });
});
