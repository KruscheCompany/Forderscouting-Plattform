import { api } from "boot/axios";
import documentPreview from "src/mixins/documentPreview";

jest.mock("boot/axios", () => ({ api: { post: jest.fn() } }));

const makeComponent = () => ({
  ...documentPreview.data(),
  $t: (key) => key,
  $store: { state: { userCenter: { user: { jwt: "login-token" } } }, dispatch: jest.fn() },
});
const load = (component, file) => documentPreview.methods.loadDocumentPreview.call(component, file);

beforeEach(() => {
  jest.resetAllMocks();
  process.env.VUE_APP_MAIN_URL = "https://api.example.de";
});

test("the preview address carries a token for this file, never the login token", async () => {
  api.post.mockResolvedValue({ data: { token: "file-token" } });
  const component = makeComponent();
  expect(await load(component, { id: 50 })).toBe(true);
  expect(api.post).toHaveBeenCalledWith("/api/file/50/token");
  expect(component.previewDocumentData).toContain("file=https://api.example.de/api/file/50?token=file-token");
  expect(component.previewDocumentData).not.toContain("login-token");
});

test("a refused file shows the error and no earlier document", async () => {
  api.post.mockRejectedValue({ response: { data: { error: { message: "Datei nicht gefunden" } } } });
  const component = { ...makeComponent(), previewDocumentData: "earlier document" };
  expect(await load(component, { id: 50 })).toBe(false);
  expect(component.previewDocumentData).toBeNull();
  expect(component.$store.dispatch).toHaveBeenCalledWith("notifications/pushToast", {
    kind: "negative",
    title: "Datei nicht gefunden",
  });
});
