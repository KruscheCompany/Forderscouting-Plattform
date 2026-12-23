import { ownListTarget } from "components/projectDashboard/ownListTarget";

const a1 = { id: 72, title: "Gemeinde A1" };
const landkreis = { id: 6, title: "Landkreis A" };

describe("ownListTarget", () => {
  it("gives a guest the list of their location's municipality", () => {
    const details = { assignedLocation: { id: 1, municipality: a1 }, resolved: { municipality: a1 } };
    expect(ownListTarget(details, { isGuest: true })).toEqual({ type: "municipality", id: 72, title: "Gemeinde A1" });
  });

  it("gives municipal users their own municipality's list", () => {
    const details = { municipality: a1, resolved: { municipality: a1 } };
    expect(ownListTarget(details)).toEqual({ type: "municipality", id: 72, title: "Gemeinde A1" });
  });

  it("ignores a guest's stored municipality and landkreis when they have no location", () => {
    const details = { municipality: a1, landkreis, resolved: { municipality: null } };
    expect(ownListTarget(details, { isGuest: true })).toBeNull();
  });

  it("gives an old landkreis-only user the district list", () => {
    const details = { landkreis, resolved: { municipality: null } };
    expect(ownListTarget(details)).toEqual({ type: "landkreis", id: 6, title: "Landkreis A" });
  });

  it("falls back to the stored municipality while the details are not resolved", () => {
    expect(ownListTarget({ municipality: a1 })).toEqual({ type: "municipality", id: 72, title: "Gemeinde A1" });
  });

  it("has no list without any anchor", () => {
    expect(ownListTarget({})).toBeNull();
    expect(ownListTarget(undefined)).toBeNull();
  });
});
