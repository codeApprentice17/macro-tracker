// Reads a barcode with the camera, or takes the number typed in. Not a screen itself.
import { element, button } from "../../core/dom.js";
import { cleanBarcode } from "../rules/food-database.js";

// iPhones have no barcode reader of their own. sw.js keeps a copy, so scanning works with a poor signal.
const LIBRARY = "https://cdn.jsdelivr.net/npm/barcode-detector@3.2.6/dist/iife/ponyfill.js";

// The scanning library is only fetched when someone first scans
function loadLibrary() {
  if (window.BarcodeDetectionAPI) return Promise.resolve(window.BarcodeDetectionAPI);
  return new Promise((resolve, reject) => {
    const script = element("script", { src: LIBRARY, crossOrigin: "anonymous" });
    script.onload = () => resolve(window.BarcodeDetectionAPI);
    script.onerror = () => {
      script.remove();
      reject(new Error("The scanner could not be loaded."));
    };
    document.head.append(script);
  });
}

// How long to wait between looks at the camera picture, in milliseconds
const PAUSE = 150;
// This many failures in a row means the reader itself is not working
const MAX_FAILURES = 10;

export function barcodeScanner({ found, prefix = "barcode", label = "Scan barcode" }) {
  const video = element("video", { muted: true, autoplay: true, hidden: true });
  video.setAttribute("playsinline", "");
  const number = element("input", { id: `${prefix}-number`, inputMode: "numeric", autocomplete: "off" });
  const start = button(label, () => scan());
  const cancel = button("Stop camera", () => { stop(); status.textContent = ""; });
  cancel.hidden = true;
  const status = element("p", { id: `${prefix}-status`, role: "status" });
  const hint = element("p", { hidden: true }, element("small", {}, "Hold the barcode level and well lit, about 6 inches (15 cm) away."));
  const typed = () => {
    stop();
    found(number.value);
    number.value = "";
  };
  const look = button("Look up", typed);
  // Enter here looks the number up, instead of adding the food
  number.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    typed();
  });
  const node = element("div", { className: "fields" }, start, video, hint, cancel, status,
    element("label", {}, "Or type the barcode number", number), look);

  // Counts starts and stops, so a camera that opens late is closed again
  let run = 0;
  let stream;
  function stop() {
    run += 1;
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
    video.srcObject = null;
    video.hidden = hint.hidden = cancel.hidden = true;
    start.hidden = false;
  }

  async function scan() {
    stop();
    const mine = run;
    start.hidden = true;
    cancel.hidden = false;
    status.textContent = "Starting the camera…";
    try {
      const { BarcodeDetector } = await loadLibrary();
      const reader = new BarcodeDetector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e"] });
      // Phones give a small picture unless asked, too coarse for the thin bars
      const camera = { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1080 } };
      const opened = await window.navigator.mediaDevices.getUserMedia({ video: camera });
      if (mine !== run) return opened.getTracks().forEach((track) => track.stop());
      stream = opened;
      video.srcObject = stream;
      video.hidden = hint.hidden = false;
      await video.play();
      status.textContent = "Looking for a barcode...";
      let failures = 0;
      while (mine === run) {
        // Leaving the screen or the app turns the camera off
        if (document.hidden || !video.isConnected || video.closest("section[hidden]")) return stop();
        // Nothing to read until the first picture has arrived
        if (video.readyState >= 2) {
          try {
            const seen = await reader.detect(video);
            failures = 0;
            const code = seen.map((one) => cleanBarcode(one.rawValue)).find(Boolean);
            if (code && mine === run) {
              stop();
              status.textContent = "";
              return found(code);
            }
          } catch (error) {
            failures += 1;
            if (failures >= MAX_FAILURES && mine === run) {
              console.warn("Could not read the camera picture:", error);
              stop();
              status.textContent = "The scanner is not working. Type the number under the barcode instead.";
              return;
            }
          }
        }
        await new Promise((resolve) => setTimeout(resolve, PAUSE));
      }
    } catch (error) {
      if (mine !== run) return;
      stop();
      status.textContent = error?.name === "NotAllowedError"
        ? "Camera access was not allowed. Type the number under the barcode instead."
        : "The camera is not available. Type the number under the barcode instead.";
    }
  }

  return { node, stop };
}
