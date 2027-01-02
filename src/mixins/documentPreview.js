import { api } from "boot/axios";
import { errorMessage } from "src/utils/errorMessage";

const VIEWER_URL = "https://pdf.foerderscouting-plattform.de/generic/web/viewer_readonly.html";

// For components that show an uploaded file in the PDF viewer.
export default {
  data() {
    return { previewDocumentData: null };
  },
  methods: {
    // The address ends up in web server logs, so it carries a short-lived
    // token for this one file instead of the login token.
    async loadDocumentPreview(file) {
      this.previewDocumentData = null;
      try {
        const { data } = await api.post(`/api/file/${file.id}/token`);
        this.previewDocumentData = `${VIEWER_URL}?file=${process.env.VUE_APP_MAIN_URL}/api/file/${file.id}?token=${data.token}`;
        return true;
      } catch (error) {
        this.$store.dispatch("notifications/pushToast", { kind: "negative", title: this.$t(errorMessage(error)) });
        return false;
      }
    }
  }
};
