import { transferRecipients } from "components/user/settings/transferRecipients";

const user = (id, detail, extra = {}) => ({ id, username: `u${id}`, user_detail: detail, ...extra });
const inA1 = { municipality: { id: 72 } };
const inA2 = { municipality: { id: 73 } };
const inLandkreis = { landkreis: { id: 6 } };
const guestIn = municipalityId => ({ assignedLocation: { id: 1, municipality: { id: municipalityId } } });
const ids = users => users.map(u => u.id);

const users = [
  user(1, inA1),
  user(2, inA1),
  user(3, inA2),
  user(4, guestIn(72), { isGuest: true }),
  user(5, guestIn(72), { role: { type: "guest" } }),
  user(6, inLandkreis),
  user(7, inLandkreis),
  user(8, null)
];

describe("transferRecipients", () => {
  it("offers the others of the owner's municipality, without guests", () => {
    expect(ids(transferRecipients(users, user(1, inA1)))).toEqual([2]);
  });

  it("offers a district owner the others of their Landkreis", () => {
    expect(ids(transferRecipients(users, user(6, inLandkreis)))).toEqual([7]);
  });

  it("does not mix a Landkreis with a municipality user who also has that Landkreis", () => {
    const mixed = user(9, { ...inA1, ...inLandkreis });
    expect(ids(transferRecipients([...users, mixed], user(6, inLandkreis)))).toEqual([7]);
    expect(ids(transferRecipients(users, mixed))).toEqual([1, 2]);
  });

  it("takes a guest owner's municipality from their location, not from the profile", () => {
    const guest = user(4, { ...guestIn(72), ...inA2 }, { role: { type: "guest" } });
    expect(ids(transferRecipients(users, guest))).toEqual([1, 2]);
  });

  it("offers everyone except guests when any administration is allowed", () => {
    expect(ids(transferRecipients(users, null, { anyAdministration: true }))).toEqual([1, 2, 3, 6, 7, 8]);
  });

  it("offers nobody for an owner without a municipality or Landkreis", () => {
    expect(transferRecipients(users, user(8, null))).toEqual([]);
    expect(transferRecipients(users, null)).toEqual([]);
  });

  it("compares the owner id whether it is a number or a string", () => {
    expect(ids(transferRecipients(users, user("1", inA1)))).toEqual([2]);
  });

  it("copes with a user list that is not loaded yet", () => {
    expect(transferRecipients(undefined, user(1, inA1))).toEqual([]);
  });
});
