<template>
  <q-dialog @before-show="getLocationEntryInfo" v-model="$_options">
    <q-card class="q-pa-md radius-10" style="width: 532px; max-width: 90vw;">
      <div>
        <h6 class="text-center font-24 q-mt-md">
          {{
            !!editingId
              ? $t("editLocationEntry")
              : $t("administrativeAreas.createLocationEntry")
          }}
        </h6>
        <q-form @submit.prevent="
          !!editingId ? editLocationEntry() : createLocationEntry()
          " class="q-gutter-sm q-px-md q-mb-md">
          <div class="items-center">
            <div class="col-12 col-md-3">
              <p class="font-14 no-margin">
                {{ $t("myData.title") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <q-input outlined class="no-shadow input-radius-6" v-model="form.title"
                :rules="[val => !!val || $t('Required')]" :placeholder="$t('administrativeAreas.locationEntryName')" />
            </div>
          </div>
          <div class="items-center q-mb-md">
            <div class="col-12 col-md-3 ">
              <p class="font-14 no-margin ">
                {{ $t("userAdministration.administration") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <MunicipalitySelect :currentMunicipality="form.municipality"
                @update:municipality="handleMunicipalitySelected"
                :rules="[val => (!!val && !!val.id) || $t('Required')]" />
            </div>
          </div>
          <div class="q-mb-md">
            <p class="font-14 no-margin">{{ $t("administrativeAreas.postalCode") }}</p>
            <q-input outlined class="no-shadow input-radius-6" v-model="form.postalCode" maxlength="5"
              inputmode="numeric" placeholder="25884"
              :rules="[val => !val || /^\d{5}$/.test(val) || $t('Bitte geben Sie eine fünfstellige Postleitzahl an')]" />
          </div>
          <div class="q-mb-md">
            <p class="font-14 no-margin">{{ $t("administrativeAreas.position") }}</p>
            <p class="text-caption text-grey-7 q-mb-sm">{{ $t("administrativeAreas.positionPickerHint") }}</p>
            <PositionPicker :position="position" @pick="Object.assign(form, $event)" />
            <div class="row q-col-gutter-sm q-mt-xs">
              <q-input v-for="key in ['latitude', 'longitude']" :key="key" outlined class="col no-shadow input-radius-6"
                v-model="form[key]" inputmode="decimal" clearable :label="$t(`administrativeAreas.${key}`)"
                :error="!positionValid" hide-bottom-space />
            </div>
            <p v-if="!positionValid" class="text-caption text-negative no-margin">
              {{ $t("Bitte geben Sie einen gültigen Breiten- und Längengrad in Deutschland an") }}
            </p>
          </div>
          <div class="row q-col-gutter-sm">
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
import MunicipalitySelect from "components/Municipality/MunicipalitySelect.vue";
import PositionPicker from "components/Location/PositionPicker.vue";
import { isValidPosition, parseCoordinate } from "src/utils/projectMap";

const emptyForm = () => ({
  title: "",
  municipality: { id: null, title: "" },
  postalCode: "",
  latitude: null,
  longitude: null
});

export default {
  name: "createLocationEntryDialog",
  props: {
    dialogState: { type: Boolean, default: false },
    editingId: { type: Number, default: null }
  },
  components: {
    MunicipalitySelect,
    PositionPicker
  },
  data() {
    return {
      form: emptyForm(),
      isLoading: false
    };
  },
  methods: {
    createLocationEntry() {
      return this.save("municipality/createLocationEntry", { municipality: this.form.municipality });
    },
    editLocationEntry() {
      return this.save("municipality/editLocationEntry", {
        id: this.editingId,
        municipality: this.form.municipality.id
      });
    },
    async save(action, payload) {
      if (!this.positionValid) return;
      this.isLoading = true;
      const res = await this.$store.dispatch(action, {
        ...payload,
        title: this.form.title,
        postalCode: this.form.postalCode || null,
        latitude: parseCoordinate(this.form.latitude),
        longitude: parseCoordinate(this.form.longitude)
      });
      this.isLoading = false;
      if (res !== false) this.$_options = false;
    },
    getLocationEntryInfo() {
      const saved = this.$store.state.location.locations.find(({ id }) => id === this.editingId);
      if (!saved) {
        this.form = emptyForm();
        return;
      }
      this.form = {
        title: saved.title,
        municipality: saved.municipality
          ? { id: saved.municipality.id, title: saved.municipality.title }
          : emptyForm().municipality,
        postalCode: saved.postalCode || "",
        latitude: saved.latitude,
        longitude: saved.longitude
      };
    },
    handleMunicipalitySelected(municipality) {
      this.form.municipality = municipality;
    }
  },
  computed: {
    positionValid() {
      return isValidPosition(this.form.latitude, this.form.longitude);
    },
    position() {
      const latitude = parseCoordinate(this.form.latitude);
      return latitude !== null && this.positionValid ? [latitude, parseCoordinate(this.form.longitude)] : null;
    },
    $_options: {
      get: function () {
        return this.dialogState;
      },
      set: function (val) {
        this.form = emptyForm();
        this.$emit("update", val);
      }
    }
  }
};
</script>
