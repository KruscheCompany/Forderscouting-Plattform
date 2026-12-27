import Vue from "vue";
import Vuex from "vuex";
import createPersistedState from "vuex-persistedstate";
import { reducePersistedState, safeSetState } from "./persistence";
import errorDialog from "./errorDialog";
import userCenter from "./userCenter";
import project from "./project";
import general from "./general";
import category from "./category";
import tag from "./tag";
import municipality from "./municipality";
import funding from "./funding";
import ai from "./ai";
import federalState from "./federalState";
import fundingSource from "./fundingSource";
import landkreis from "./landkreis";
import location from "./location";
import notifications from "./notifications";
import idea from "./idea";

Vue.use(Vuex);
/*
 * If not building with SSR mode, you can
 * directly export the Store instantiation;
 *
 * The function below can be async too; either use
 * async/await or return a Promise which resolves
 * with the Store instance.
 */

export default function(/* { ssrContext } */) {
  const Store = new Vuex.Store({
    modules: {
      errorDialog,
      userCenter,
      project,
      general,
      category,
      tag,
      municipality,
      funding,
      ai,
      federalState,
      fundingSource,
      landkreis,
      location,
      notifications,
      idea
    },
    plugins: [
      createPersistedState({
        key: "amt-viot",
        storage: window.sessionStorage,
        reducer: state => reducePersistedState(state),
        setState: safeSetState
      })
    ],
    // enable strict mode (adds overhead!)
    // for dev mode only
    strict: process.env.DEV
  });

  // add this so that we export store

  return Store;
}
