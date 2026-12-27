<template>
  <vue-html2pdf ref="pdf" :show-layout="false" :float-layout="true" :enable-download="false" :preview-modal="true"
    :manual-pagination="true" pdf-content-width="1060px" :html-to-pdf-options="options">
    <section slot="pdf-content" class="print">
      <h1>{{ title }}</h1>
      <p v-for="line in lines" :key="line">{{ line }}</p>
      <p>{{ $t("regionDashboard.asOf", { date: today }) }}</p>
      <table>
        <thead>
          <tr>
            <th v-for="col in columns" :key="col.name" :class="`text-${col.align}`">{{ col.label }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="project in projects" :key="project.id">
            <td v-for="col in columns" :key="col.name" :class="`text-${col.align}`">{{ cell(col, project) }}</td>
          </tr>
        </tbody>
      </table>
    </section>
  </vue-html2pdf>
</template>

<script>
import VueHtml2pdf from "vue-html2pdf";
import projectListColumns from "src/mixins/projectListColumns";

export default {
  name: "ProjectListPrint",
  components: { VueHtml2pdf },
  mixins: [projectListColumns],
  props: {
    title: { type: String, default: "" },
    lines: { type: Array, default: () => [] },
    projects: { type: Array, required: true },
  },
  data() {
    return {
      options: {
        margin: [24, 24, 24, 24],
        html2canvas: { scale: 2, letterRendering: true },
        jsPDF: { unit: "pt", format: "a4", orientation: "landscape" },
        pagebreak: { mode: ["css", "legacy"], avoid: "tr" },
      },
    };
  },
  computed: {
    today() {
      return new Date().toLocaleDateString(this.$i18n.locale === "de" ? "de-DE" : "en-GB");
    },
  },
  methods: {
    cell({ field, format }, project) {
      const value = typeof field === "function" ? field(project) : project[field];
      return format ? format(value) : value;
    },
    // generatePdf() would hide a failure; with manual pagination it does nothing else.
    async print() {
      this.$q.loading.show();
      try {
        await this.$refs.pdf.downloadPdf();
      } catch (error) {
        this.$store.dispatch("notifications/pushToast", {
          kind: "negative",
          title: this.$t("regionDashboard.printFailed"),
        });
      } finally {
        this.$q.loading.hide();
      }
    },
  },
};
</script>

<style lang="sass" scoped>
.print
  color: #1b2a78
  font-size: 14px

  h1
    margin: 0 0 8px
    font-size: 24px
    line-height: 30px
    font-weight: 700

  p
    margin: 0 0 4px

  table
    width: 100%
    margin-top: 16px
    border-collapse: collapse

  th, td
    padding: 8px 10px
    border-bottom: 1px solid #dfe4f5
    vertical-align: top

  th
    color: #6b74a0
</style>
