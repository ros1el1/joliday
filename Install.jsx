import React, { useState, useEffect } from "react";
let promptEvent;
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  promptEvent = event;
});
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  navigator.serviceWorker
    .register("./sw.js")
    .catch(() => console.warn("Offline shell unavailable"));
}
export default function Install() {
  const [installed, done] = useState(
    window.matchMedia("(display-mode: standalone)").matches ||
      navigator.standalone,
  );
  const [help, toggle] = useState(false);
  useEffect(() => {
    const complete = () => done(true);
    window.addEventListener("appinstalled", complete);
    return () => window.removeEventListener("appinstalled", complete);
  }, []);
  if (installed) return null;
  return (
    <>
      <button
        className="action"
        onClick={async () => {
          if (!promptEvent) return toggle(!help);
          const prompt = promptEvent;
          promptEvent = null;
          await prompt.prompt();
        }}
      >
        Install Joliday
      </button>
      {help && (
        <p>
          On iPhone or iPad, open Safari’s Share menu and choose Add to Home
          Screen. In Chrome or Edge, open the browser menu and select Install
          app or Add to Home screen.
        </p>
      )}
    </>
  );
}
