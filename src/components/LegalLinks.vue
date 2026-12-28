<template>
  <div>
    <q-item v-close-popup clickable class="menu-link" role="link" :href="$router.resolve('/impressum').href"
      target="_blank">
      <q-item-section>{{ $t("imprint") }}</q-item-section>
    </q-item>
    <q-item v-close-popup clickable class="menu-link" role="link"
      :href="$router.resolve('/datenschutzerklaerung').href" target="_blank">
      <q-item-section>{{ $t("dataProtectionDeclaration") }}</q-item-section>
    </q-item>
    <q-item v-close-popup clickable class="menu-link" role="button"
      @click="$store.commit('userCenter/changeShowCookieBox', true)">
      <q-item-section>{{ $t("Change Cookie settings") }}</q-item-section>
    </q-item>
  </div>
</template>

<script>
export default { name: "LegalLinks" };
</script>
