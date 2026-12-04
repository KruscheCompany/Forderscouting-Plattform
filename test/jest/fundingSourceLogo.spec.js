import {
  fundingSourcesSignature,
  resolveFundingSourceLogo
} from "src/utils/fundingSourceLogo";

const API = "https://api.example";

describe("resolveFundingSourceLogo", () => {
  test("an uploaded logo comes first, the bundled flag is the fallback", () => {
    expect(resolveFundingSourceLogo({ key: "bayern", logoUrl: "/uploads/b.png" }, API)).toEqual({
      primary: "https://api.example/uploads/b.png",
      fallback: "/funding-sources/bayern.svg"
    });
  });

  test("without an upload the bundled flag is used", () => {
    expect(resolveFundingSourceLogo({ key: "eu", logoUrl: null }, API)).toEqual({
      primary: "/funding-sources/eu.svg",
      fallback: null
    });
  });

  test.each(["landkreis", "stiftung"])("%s never asks for a bundled file (there is none)", key => {
    expect(resolveFundingSourceLogo({ key, logoUrl: null }, API)).toEqual({ primary: null, fallback: null });
    expect(resolveFundingSourceLogo({ key, logoUrl: "/uploads/x.png" }, API)).toEqual({
      primary: "https://api.example/uploads/x.png",
      fallback: null
    });
  });
});

describe("fundingSourcesSignature", () => {
  test("is equal for a new array with the same sources", () => {
    const source = { key: "eu", logoUrl: null };
    expect(fundingSourcesSignature([source])).toBe(fundingSourcesSignature([{ ...source }]));
  });

  test("changes when a logo changes, in either response shape", () => {
    const before = fundingSourcesSignature([{ key: "eu", logoUrl: null }]);
    expect(fundingSourcesSignature([{ key: "eu", logoUrl: "/uploads/a.png" }])).not.toBe(before);
    expect(fundingSourcesSignature([{ key: "eu", logo: { url: "/uploads/a.png" } }])).toBe(
      fundingSourcesSignature([{ key: "eu", logoUrl: "/uploads/a.png" }])
    );
  });

  test("handles a missing list", () => {
    expect(fundingSourcesSignature(undefined)).toBe("");
  });
});
