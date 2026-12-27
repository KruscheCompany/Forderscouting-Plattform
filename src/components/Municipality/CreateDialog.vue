<template>
  <q-dialog @before-show="getMunicipalityInfo" v-model="$_options">
    <q-card class="q-pa-md radius-10" style="width: 532px; max-width: 90vw;">
      <div>
        <h6 class="text-center font-24 q-mt-md">
          {{
            !!editingId
              ? $t("editAdministration")
              : $t("administrativeAreas.createAdministration")
          }}
        </h6>
        <q-form @submit.prevent="
          !!editingId ? editMunicipality() : createMunicipality()
          " class="q-gutter-sm q-px-md q-mb-md">
          <div class="items-center">
            <div class="col-12 col-md-3">
              <p class="font-14 no-margin">
                {{ $t("myData.title") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <q-input outlined class="no-shadow input-radius-6" v-model="form.title"
                :rules="[val => !!val || $t('Required')]" :placeholder="$t('administrativeAreas.administrationName')" />
            </div>
          </div>
          <div class="items-center">
            <div class="col-12 col-md-3 ">
              <p class="font-14 no-margin ">
                {{ $t("personalData.location") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <q-input outlined class="no-shadow input-radius-6" v-model="form.location"
                :rules="[val => !!val || $t('Required')]" :placeholder="$t('adminstrationLocation')" />
            </div>
          </div>
          <div class="items-center">
            <div class="col-12 col-md-3">
              <p class="font-14 no-margin">
                {{ $t("administrativeAreas.selectLandkreise") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <q-select outlined multiple use-chips class="no-shadow input-radius-6" v-model="form.landkreise"
                :options="landkreiseOptions" option-value="id" option-label="title" emit-value map-options
                :placeholder="$t('administrativeAreas.selectLandkreise')" />
            </div>
          </div>
          <div class="items-center">
            <div class="col-12 col-md-3">
              <p class="font-14 no-margin">
                {{ $t("administrativeAreas.financeContactEmail") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <q-input outlined type="email" class="no-shadow input-radius-6" v-model="form.financeContactEmail"
                :placeholder="$t('administrativeAreas.financeContactEmail')" />
            </div>
          </div>
          <div class="items-center">
            <div class="col-12 col-md-3">
              <p class="font-14 no-margin">
                {{ $t("administrativeAreas.financeContactFirstName") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <q-input outlined class="no-shadow input-radius-6" v-model="form.financeContactFirstName"
                :placeholder="$t('administrativeAreas.financeContactFirstName')" />
            </div>
          </div>
          <div class="items-center">
            <div class="col-12 col-md-3">
              <p class="font-14 no-margin">
                {{ $t("administrativeAreas.financeContactLastName") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <q-input outlined class="no-shadow input-radius-6" v-model="form.financeContactLastName"
                :placeholder="$t('administrativeAreas.financeContactLastName')" />
            </div>
          </div>
          <div class="items-center">
            <div class="col-12 col-md-3">
              <p class="font-14 no-margin">
                {{ $t("administrativeAreas.personnelContactEmail") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <q-input outlined type="email" class="no-shadow input-radius-6" v-model="form.personnelContactEmail"
                :placeholder="$t('administrativeAreas.personnelContactEmail')" />
            </div>
          </div>
          <div class="items-center">
            <div class="col-12 col-md-3">
              <p class="font-14 no-margin">
                {{ $t("administrativeAreas.personnelContactFirstName") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <q-input outlined class="no-shadow input-radius-6" v-model="form.personnelContactFirstName"
                :placeholder="$t('administrativeAreas.personnelContactFirstName')" />
            </div>
          </div>
          <div class="items-center">
            <div class="col-12 col-md-3">
              <p class="font-14 no-margin">
                {{ $t("administrativeAreas.personnelContactLastName") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <q-input outlined class="no-shadow input-radius-6" v-model="form.personnelContactLastName"
                :placeholder="$t('administrativeAreas.personnelContactLastName')" />
            </div>
          </div>
          <q-toggle v-model="form.guestIdeasEnabled" color="primary" :label="$t('ideas.switchLabel')" />
          <div class="row q-col-gutter-sm q-mt-md">
            <div class="col">
              <q-btn :label="$t('category&Keyword.cancel')" outline v-close-popup size="16px" color="primary" no-caps
                class="no-shadow q-py-xs full-width radius-6" />
            </div>
            <div class="col">
              <q-btn :label="!!editingId
                ? $t('fundingTableOptions.edit')
                : $t('category&Keyword.save')
                " type="submit" unelevated size="16px" color="primary" no-caps
                class="no-shadow q-py-xs full-width radius-6" :loading="isLoading" />
            </div>
          </div>
        </q-form>
      </div>
    </q-card>
  </q-dialog>
</template>

<script>
export default {
  name: "createMunicipalityDialog",
  props: {
    dialogState: { type: Boolean, default: false },
    editingId: { type: Number, default: null }
  },
  data() {
    return {
      form: {
        title: "",
        location: "",
        landkreise: [],
        financeContactEmail: "",
        financeContactFirstName: "",
        financeContactLastName: "",
        personnelContactEmail: "",
        personnelContactFirstName: "",
        personnelContactLastName: "",
        guestIdeasEnabled: false
      },
      municipality: {},
      isLoading: false
    };
  },
  methods: {
    async createMunicipality() {
      if (!!this.form.title && !!this.form.location) {
        this.isLoading = true;
        const res = await this.$store.dispatch(
          "municipality/createMunicipality",
          {
            title: this.form.title,
            location: this.form.location,
            landkreise: this.form.landkreise,
            financeContactEmail: this.form.financeContactEmail,
            financeContactFirstName: this.form.financeContactFirstName,
            financeContactLastName: this.form.financeContactLastName,
            personnelContactEmail: this.form.personnelContactEmail,
            personnelContactFirstName: this.form.personnelContactFirstName,
            personnelContactLastName: this.form.personnelContactLastName,
            guestIdeasEnabled: this.form.guestIdeasEnabled
          }
        );
        this.isLoading = false;
        if (res !== false) {
          this.$_options = false;
          this.form.title = "";
          this.form.location = "";
          this.form.landkreise = [];
        }
      }
    },
    async editMunicipality() {
      if (!!this.form.title && this.form.location && !!this.editingId) {
        if (
          this.form.title !== this.municipality.title ||
          this.form.location !== this.municipality.verwaltungssitz ||
          JSON.stringify(this.form.landkreise) !== JSON.stringify(this.municipality.landkreise) ||
          this.form.financeContactEmail !== this.municipality.financeContactEmail ||
          this.form.financeContactFirstName !== this.municipality.financeContactFirstName ||
          this.form.financeContactLastName !== this.municipality.financeContactLastName ||
          this.form.personnelContactEmail !== this.municipality.personnelContactEmail ||
          this.form.personnelContactFirstName !== this.municipality.personnelContactFirstName ||
          this.form.personnelContactLastName !== this.municipality.personnelContactLastName ||
          this.form.guestIdeasEnabled !== Boolean(this.municipality.guestIdeasEnabled)
        ) {
          this.isLoading = true;
          const res = await this.$store.dispatch(
            "municipality/editMunicipality",
            {
              id: this.editingId,
              title: this.form.title,
              location: this.form.location,
              landkreise: this.form.landkreise,
              financeContactEmail: this.form.financeContactEmail,
              financeContactFirstName: this.form.financeContactFirstName,
              financeContactLastName: this.form.financeContactLastName,
              personnelContactEmail: this.form.personnelContactEmail,
              personnelContactFirstName: this.form.personnelContactFirstName,
              personnelContactLastName: this.form.personnelContactLastName,
              // Left out when unchanged: the leader may have switched it since this list was loaded.
              ...(this.form.guestIdeasEnabled !== Boolean(this.municipality.guestIdeasEnabled) && {
                guestIdeasEnabled: this.form.guestIdeasEnabled
              })
            }
          );
          this.isLoading = false;
          if (res !== false) {
            this.$_options = false;
            this.form.title = "";
            this.form.location = "";
            this.form.landkreise = [];
          }
        } else {
          this.$store.dispatch("notifications/pushToast", { kind: "negative", title: this.$t("Bitte wählen Sie einen anderen Titel oder anderen Ort aus") });
        }
      }
    },
    async getMunicipalityInfo() {
      if (!!this.editingId) {
        const municipality = this.$store.state.municipality.municipalities.find(
          mun => {
            return mun.id === this.editingId;
          }
        );
        if (!!municipality) {
          this.municipality = municipality;
          this.form.title = municipality.title;
          this.form.location = municipality.verwaltungssitz;
          this.form.financeContactEmail = municipality.financeContactEmail || "";
          this.form.financeContactFirstName = municipality.financeContactFirstName || "";
          this.form.financeContactLastName = municipality.financeContactLastName || "";
          this.form.personnelContactEmail = municipality.personnelContactEmail || "";
          this.form.personnelContactFirstName = municipality.personnelContactFirstName || "";
          this.form.personnelContactLastName = municipality.personnelContactLastName || "";
          this.form.guestIdeasEnabled = Boolean(municipality.guestIdeasEnabled);
          if (municipality.landkreise) {
            if (Array.isArray(municipality.landkreise)) {
              this.form.landkreise = municipality.landkreise.map(lk => lk.id || lk);
            } else {
              this.form.landkreise = [];
            }
          } else {
            this.form.landkreise = [];
          }
        }
      }
    },
    loadLandkreise() {
      this.$store.dispatch("landkreis/getLandkreise");
    }
  },
  computed: {
    $_options: {
      get: function () {
        return this.dialogState;
      },
      set: function (val) {
        this.form.title = "";
        this.form.location = "";
        this.form.landkreise = [];
        this.form.financeContactEmail = "";
        this.form.financeContactFirstName = "";
        this.form.financeContactLastName = "";
        this.form.personnelContactEmail = "";
        this.form.personnelContactFirstName = "";
        this.form.personnelContactLastName = "";
        this.form.guestIdeasEnabled = false;
        this.$emit("update", val);
      }
    },
    landkreiseOptions() {
      const landkreise = this.$store.state.landkreis.landkreise;
      if (!Array.isArray(landkreise)) {
        return [];
      }
      return [...landkreise].sort((a, b) => a.title.localeCompare(b.title));
    }
  },
  mounted() {
    this.loadLandkreise();
  }
};
</script>

<style></style>
