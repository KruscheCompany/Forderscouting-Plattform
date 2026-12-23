import { leadsProject } from "components/projectDashboard/leadsProject";

const inA = { municipality: { id: 1 }, landkreis: null };
const inB = { municipality: { id: 2 }, landkreis: null };
const district = { municipality: null, landkreis: { id: 9 } };

describe("leadsProject", () => {
  it("is true for a municipal leader only in their own municipality", () => {
    const details = { municipality: { id: 1 } };
    const roles = { isLeader: true };
    expect(leadsProject(inA, details, roles)).toBe(true);
    expect(leadsProject(inB, details, roles)).toBe(false);
    expect(leadsProject(district, details, roles)).toBe(false);
  });

  it("is true for a district leader only for projects of their own Landkreis itself", () => {
    const roles = { isDistrictLeader: true };
    expect(leadsProject(district, { landkreis: { id: 9 } }, roles)).toBe(true);
    expect(leadsProject(district, { landkreis: { id: 8 } }, roles)).toBe(false);
    expect(leadsProject(inA, { landkreis: { id: 9 } }, roles)).toBe(false);
  });

  it("is false for other roles and while data is missing", () => {
    expect(leadsProject(inA, { municipality: { id: 1 } })).toBe(false);
    expect(leadsProject(null, null, { isLeader: true })).toBe(false);
    expect(leadsProject({}, {}, { isLeader: true })).toBe(false);
    expect(leadsProject({}, undefined, { isDistrictLeader: true })).toBe(false);
  });
});
