<template>
  <q-card tag="section" class="conversation column no-wrap bg-white radius-20 shadow-1 q-pa-lg font-16">
    <h3 class="heading font-20 text-weight-bold q-mt-none q-mb-md">{{ $t("ideas.conversation") }}</h3>
    <p v-if="!entries.length" class="text-blue-grey-10">{{ $t("ideas.threadEmpty") }}</p>
    <div v-else class="messages scroll" tabindex="0" role="region" :aria-label="$t('ideas.messages')">
      <ul class="list">
        <template v-for="entry in entries">
          <li v-if="entry.startsDay" :key="`day-${entry.id}`" class="note">{{ formatDay(entry.createdAt) }}</li>
          <li v-if="entry.kind === 'edited'" :key="entry.id" class="note">
            <q-icon name="edit" size="16px" class="q-mr-xs" />
            {{ $t(isGuest ? "ideas.editedByYou" : "ideas.editedBy", { name: entry.authorName, time: formatTime(entry.createdAt) }) }}
            <template v-if="entry.reopened">{{ $t("ideas.isOpenAgain") }}</template>
          </li>
          <li v-else-if="entry.kind === 'decision'" :key="entry.id" class="bubble" :class="{ 'bubble--own': !isGuest }">
            <div class="row items-center justify-between decision">
              <strong>{{ $t(`ideas.status.${entry.decision}`) }}</strong>
              <span class="font-14 text-blue-grey-10">{{ writer(entry, "ideas.yourAnswer") }}</span>
            </div>
            <p class="text q-mt-sm q-mb-none">{{ entry.text }}</p>
            <IdeaAppointment v-if="entry.decision === 'meeting'" :message="entry" class="q-mt-sm" />
          </li>
          <li v-else :key="entry.id" class="reply" :class="{ 'reply--own': isOurs(entry) }">
            <span class="font-14 text-blue-grey-10">{{ writer(entry, "ideas.you") }}</span>
            <p class="bubble text q-mb-none" :class="{ 'bubble--own': isOurs(entry) }">{{ entry.text }}</p>
          </li>
        </template>
      </ul>
    </div>

    <form class="q-mt-md" @submit.prevent="submit">
      <q-input v-model="text" outlined autogrow type="textarea" maxlength="20000" class="no-shadow input-radius-6"
        :label="isGuest ? $t('ideas.messageToMunicipality') : $t('ideas.messageTo', { name: idea.ownerName })" />
      <div class="row items-center justify-between q-mt-sm">
        <span class="font-14 text-blue-grey-10">{{ isGuest ? "" : $t("ideas.statusStays") }}</span>
        <q-btn type="submit" unelevated no-caps color="primary" class="radius-6" icon="send" :label="$t('ideas.send')"
          :disable="!text.trim()" :loading="sending" />
      </div>
    </form>
  </q-card>
</template>

<script>
import IdeaAppointment from "components/ideas/IdeaAppointment.vue";
import { formatDay, formatTime } from "src/utils/ideaDates";
import { conversationOf } from "src/utils/ideas";

export default {
  name: "IdeaConversation",
  components: { IdeaAppointment },
  props: {
    idea: { type: Object, required: true },
    isGuest: { type: Boolean, default: false },
    // Resolves to false when sending failed, so that the text stays.
    send: { type: Function, required: true },
  },
  data() {
    return { text: "", sending: false };
  },
  computed: {
    entries() {
      return conversationOf(this.idea.messages);
    },
  },
  methods: {
    formatDay(value) {
      return formatDay(value, this.$i18n.locale);
    },
    formatTime(value) {
      return formatTime(value, this.$i18n.locale);
    },
    isOurs({ fromGuest }) {
      return fromGuest === this.isGuest;
    },
    writer({ own, fromGuest, authorName, createdAt }, ownLabel) {
      const others = this.isGuest && !fromGuest ? this.$t("ideas.yourMunicipality") : authorName;
      return `${own ? this.$t(ownLabel) : others}, ${this.formatTime(createdAt)}`;
    },
    async submit() {
      if (this.sending || !this.text.trim()) return;
      this.sending = true;
      const sent = await this.send(this.text);
      this.sending = false;
      if (sent !== false) this.text = "";
    },
  },
};
</script>

<style lang="sass" scoped>
.heading
  line-height: 1.3

// Reversed, so that it starts scrolled to the newest message.
.messages
  display: flex
  flex-direction: column-reverse
  min-height: 0

.list
  display: flex
  flex: none
  flex-direction: column
  gap: 12px
  margin: 0
  padding: 0
  list-style: none

.note
  text-align: center
  font-size: 14px
  color: $blue-grey-10

.reply
  display: flex
  flex-direction: column
  align-self: flex-start
  align-items: flex-start
  max-width: 90%

.reply--own
  align-self: flex-end
  align-items: flex-end

.bubble
  padding: 10px 14px
  border-radius: 12px
  background: #f3f4f8

.bubble--own
  background: #e6edfb

.decision
  gap: 4px 12px

.text
  white-space: pre-line
  overflow-wrap: anywhere
</style>
