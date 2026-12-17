const form = document.getElementById("downloadForm");
const urlInput = document.getElementById("urlInput");
const apiInput = document.getElementById("apiInput");
const submitBtn = document.getElementById("submitBtn");
const statusEl = document.getElementById("status");

let selectedMode = "auto";      // auto (vidéo + audio), mute (vidéo seule), audio (audio seul)
let selectedQuality = "max";    // max, medium, low (par défaut: max)

function setupSegmentedGroup(groupId, dataAttr, onSelect) {
  const buttons = document.querySelectorAll(`#${groupId} button`);
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      buttons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      onSelect(btn.dataset[dataAttr]);
    });
  });
}

setupSegmentedGroup("modeGroup", "mode", (val) => (selectedMode = val));
setupSegmentedGroup("qualityGroup", "quality", (val) => (selectedQuality = val));

function setStatus(message, type = "") {
  statusEl.textContent = message;
  statusEl.className = `status ${type}`;
}

function mapVideoQuality(level) {
  if (level === "max") return "max";
  if (level === "medium") return "720";
  return "360";
}

function mapAudioBitrate(level) {
  if (level === "max") return "320";
  if (level === "medium") return "128";
  return "64";
}

function triggerBrowserDownload(downloadUrl, filename) {
  const a = document.createElement("a");
  a.href = downloadUrl;
  if (filename) a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const url = urlInput.value.trim();
  const apiBase = apiInput.value.trim().replace(/\/+$/, "");

  if (!url) return;

  submitBtn.disabled = true;
  setStatus("Préparation du téléchargement...");

  const payload = {
    url,
    downloadMode: selectedMode,
    videoQuality: mapVideoQuality(selectedQuality),
    audioBitrate: mapAudioBitrate(selectedQuality),
    audioFormat: "mp3",
    filenameStyle: "pretty"
  };

  try {
    const response = await fetch(`${apiBase}/`, {
      method: "POST",
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (!response.ok || data.status === "error") {
      throw new Error(data?.error?.code || "Impossible de récupérer la vidéo.");
    }

    if (data.status === "tunnel" || data.status === "redirect") {
      triggerBrowserDownload(data.url, data.filename);
      setStatus("Téléchargement lancé dans votre navigateur.", "success");
    } else if (data.status === "picker" && data.picker?.length) {
      triggerBrowserDownload(data.picker[0].url, data.filename);
      setStatus("Téléchargement lancé dans votre navigateur.", "success");
    } else {
      throw new Error("Réponse inattendue de l'API.");
    }
  } catch (err) {
    setStatus(`Erreur : ${err.message}`, "error");
  } finally {
    submitBtn.disabled = false;
  }
});