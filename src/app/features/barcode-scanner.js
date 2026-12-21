// Reads a barcode with the camera, or takes the number typed in. Not a screen itself.
import { element, button } from "../../core/dom.js";

// Fetched only when the camera is first used, so the app opens without it. iPhones have no reader of their own.
const READER = "https://cdn.jsdelivr.net/npm/barcode-detector@3.2.6/ponyfill/+esm";

export function barcodeScanner({ found }) {
  const video = element("video", { playsInline: true, muted: true, hidden: true });
  const number = element("input", { id: "barcode-number", inputMode: "numeric", autocomplete: "off" });
  const start = button("Scan barcode", () => scan());
  const cancel = button("Stop camera", () => { stop(); status.textContent = ""; });
  cancel.hidden = true;
  const status = element("p", { id: "barcode-status", role: "status" });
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
  const node = element("div", { className: "fields" }, start, video, cancel, status,
    element("label", {}, "Or type the barcode number", number), look);

  // Counts starts and stops, so a camera that opens late is closed again
  let run = 0;
  let stream;
  function stop() {
    run += 1;
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
    video.hidden = cancel.hidden = true;
    start.hidden = false;
  }

  async function scan() {
    stop();
    const mine = run;
    start.hidden = true;
    cancel.hidden = false;
    status.textContent = "Starting the camera…";
    try {
      const { BarcodeDetector } = await import(READER);
      const reader = new BarcodeDetector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e"] });
      const opened = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      if (mine !== run) return opened.getTracks().forEach((track) => track.stop());
      stream = opened;
      video.srcObject = stream;
      video.hidden = false;
      await video.play();
      status.textContent = "Point the camera at the barcode.";
      let last;
      while (mine === run) {
        // Leaving the screen or the app turns the camera off
        if (document.hidden || !video.offsetParent) return stop();
        const [seen] = await reader.detect(video).catch(() => []);
        if (mine !== run) return;
        // The same number twice in a row, to guard against a misread
        if (seen && seen.rawValue === last) {
          stop();
          status.textContent = "";
          return found(last);
        }
        last = seen?.rawValue;
        await new Promise((resolve) => setTimeout(resolve, 150));
      }
    } catch {
      if (mine !== run) return;
      stop();
      status.textContent = "Could not use the camera. Allow camera access, or type the number.";
    }
  }

  return { node, stop };
}
