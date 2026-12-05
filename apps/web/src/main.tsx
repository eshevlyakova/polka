import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./styles.css";
import "./styles/surfaces.css";
import "./styles/receipt.css";
import "./styles/voice.css";
import "./styles/composition.css";
import "./styles/cooking.css";
import "./styles/library.css";
import { initializeTelegram, telegram, storageKey } from "./telegram";
import { AccountGate } from "./components/AccountGate";
import "./styles/account.css";
import "./styles/experience.css";
initializeTelegram();
const localPreview = import.meta.env.DEV &&
  ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname) &&
  new URLSearchParams(location.search).has("preview") && !telegram?.initData;
if (localPreview && new URLSearchParams(location.search).has("resetProfile")) {
  localStorage.removeItem(storageKey);
  history.replaceState(null, "", location.pathname + "?preview");
}
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    {localPreview ? <App /> : <AccountGate>
      <App />
    </AccountGate>}
  </React.StrictMode>,
);
