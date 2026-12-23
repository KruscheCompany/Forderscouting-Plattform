import { isDistrictLevelProject, locationParentId } from "components/projects/create/projectLevel";

describe("isDistrictLevelProject", () => {
  it("is true only for a project of the Landkreis itself", () => {
    expect(isDistrictLevelProject({ landkreis: { id: 9 }, municipality: null })).toBe(true);
    expect(isDistrictLevelProject({ landkreis: null, municipality: { id: 1 } })).toBe(false);
    expect(isDistrictLevelProject({ landkreis: null, municipality: null })).toBe(false);
    expect(isDistrictLevelProject(null)).toBe(false);
  });
});

describe("locationParentId", () => {
  const leftover = { municipality: { id: 1 }, landkreis: { id: 9 } };

  it("uses the municipality a district user picked, not one left over on their profile", () => {
    expect(locationParentId({ picked: 2, userDetails: leftover, isDistrictRole: true })).toBe(2);
    expect(locationParentId({ picked: null, userDetails: leftover, isDistrictRole: true })).toBeNull();
  });

  it("uses the project's municipality when editing", () => {
    expect(locationParentId({ project: { municipality: { id: 3 } }, userDetails: leftover })).toBe(3);
    expect(locationParentId({ project: { landkreis: { id: 9 } }, userDetails: leftover, isDistrictRole: true })).toBeNull();
  });

  it("uses a municipal user's own municipality on create", () => {
    expect(locationParentId({ userDetails: { municipality: { id: 1 } } })).toBe(1);
    expect(locationParentId({ userDetails: undefined })).toBeNull();
  });

  it("uses what an admin picked, also when editing", () => {
    expect(locationParentId({ project: { municipality: { id: 3 } }, picked: 4, isAdmin: true })).toBe(4);
  });
});
