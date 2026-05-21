const dropzone = document.getElementById("dropzone");
const fileInput = document.getElementById("fileInput");
const chooseBtn = document.getElementById("chooseBtn");
const compressBtn = document.getElementById("compressBtn");
const qualityInput = document.getElementById("qualityInput");
const qualityValue = document.getElementById("qualityValue");
const formatInput = document.getElementById("formatInput");
const resultList = document.getElementById("resultList");
const usageCount = document.getElementById("usageCount");

let selectedFiles = [];

function renderUsageCount(count) {
  usageCount.textContent = Number(count || 0).toLocaleString();
}

async function loadUsageCount() {
  try {
    const resp = await fetch("/api/stats");
    const data = await resp.json();
    renderUsageCount(data.compressCount);
  } catch {
    renderUsageCount(0);
  }
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function setFiles(files) {
  selectedFiles = Array.from(files).slice(0, 20);
  compressBtn.disabled = selectedFiles.length === 0;
  if (selectedFiles.length > 0) {
    resultList.innerHTML = `<li>${selectedFiles.length} file(s) ready to compress.</li>`;
  }
}

chooseBtn.addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", (e) => setFiles(e.target.files));

qualityInput.addEventListener("input", () => {
  qualityValue.textContent = qualityInput.value;
});

["dragenter", "dragover"].forEach((eventName) => {
  dropzone.addEventListener(eventName, (e) => {
    e.preventDefault();
    dropzone.classList.add("drag");
  });
});

["dragleave", "drop"].forEach((eventName) => {
  dropzone.addEventListener(eventName, (e) => {
    e.preventDefault();
    dropzone.classList.remove("drag");
  });
});

dropzone.addEventListener("drop", (e) => {
  setFiles(e.dataTransfer.files);
});

compressBtn.addEventListener("click", async () => {
  if (selectedFiles.length === 0) return;

  compressBtn.disabled = true;
  compressBtn.textContent = "Compressing...";
  resultList.innerHTML = "<li>Processing images...</li>";

  const formData = new FormData();
  selectedFiles.forEach((file) => formData.append("images", file));
  formData.append("quality", qualityInput.value);
  formData.append("format", formatInput.value);

  try {
    const resp = await fetch("/api/compress", { method: "POST", body: formData });
    const data = await resp.json();

    if (!resp.ok) {
      throw new Error(data.error || "Compression failed");
    }
    if (data.stats) renderUsageCount(data.stats.compressCount);

    resultList.innerHTML = "";
    data.results.forEach((item) => {
      const li = document.createElement("li");
      li.className = "item";

      const title = document.createElement("strong");
      title.textContent = item.originalName;

      const sizeLine = document.createElement("span");
      sizeLine.textContent = `${formatBytes(item.inputSize)} → ${formatBytes(item.outputSize)}`;

      const saveLine = document.createElement("span");
      saveLine.textContent = `Saved ${formatBytes(item.saved)} (${item.ratio}%)`;

      const link = document.createElement("a");
      link.href = item.url;
      link.download = "";
      link.textContent = "Download compressed file";

      li.append(title, sizeLine, saveLine, link);
      resultList.appendChild(li);
    });
  } catch (err) {
    resultList.innerHTML = `<li>${err.message}</li>`;
  } finally {
    compressBtn.disabled = false;
    compressBtn.textContent = "Compress";
  }
});

loadUsageCount();
