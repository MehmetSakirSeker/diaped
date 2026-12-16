const zoneNames = [
  "Big toe",
  "Lesser toes",
  "Medial forefoot",
  "Lateral forefoot",
  "Midfoot",
  "Heel"
];

const presetScenarios = {
  normal: {
    left: [31.2, 30.8, 31.5, 31.1, 30.6, 30.9],
    right: [31.4, 30.9, 31.2, 31.0, 30.8, 31.3]
  },
  warning: {
    left: [31.3, 30.9, 33.1, 31.2, 30.7, 31.0],
    right: [31.4, 31.0, 31.3, 31.1, 30.8, 31.1]
  },
  danger: {
    left: [31.5, 31.0, 34.2, 31.4, 30.9, 31.2],
    right: [31.4, 30.9, 31.6, 31.2, 30.8, 31.1]
  }
};

let leftTemps = [...presetScenarios.normal.left];
let rightTemps = [...presetScenarios.normal.right];
let selectedZoneIndex = 2;
let currentRiskLevel = "normal";
let maxDiff = 0;
let padRemoved = false;
let displayMode = "asymmetry";
let countdownInterval = null;
let remainingSeconds = 200;
let sessionComplete = false;

const riskBanner = document.getElementById("riskBanner");
const riskTitle = document.getElementById("riskTitle");
const riskMessage = document.getElementById("riskMessage");
const maxDiffValue = document.getElementById("maxDiffValue");
const hotspotZone = document.getElementById("hotspotZone");
const therapyPermission = document.getElementById("therapyPermission");
const selectedZoneTitle = document.getElementById("selectedZoneTitle");
const inspLeftTemp = document.getElementById("inspLeftTemp");
const inspRightTemp = document.getElementById("inspRightTemp");
const inspDiffTemp = document.getElementById("inspDiffTemp");
const togglePadBtn = document.getElementById("togglePadBtn");
const padButtonText = document.getElementById("padButtonText");
const glassControls = document.getElementById("glassControls");
const layerStatus = document.getElementById("layerStatus");
const feetContainer = document.getElementById("feetContainer");
const footPressureCheck = document.getElementById("footPressureCheck");
const previousDayCheck = document.getElementById("previousDayCheck");
const glassTempRange = document.getElementById("glassTempRange");
const glassTempValue = document.getElementById("glassTempValue");
const glassTempOutput = document.getElementById("glassTempOutput");
const glassTempBadge = document.getElementById("glassTempBadge");
const glassTempCondition = document.getElementById("glassTempCondition");
const ledIndicator = document.getElementById("ledIndicator");
const ledStatusText = document.getElementById("ledStatusText");
const timerText = document.getElementById("timerText");
const therapyProgress = document.getElementById("therapyProgress");
const doseValue = document.getElementById("doseValue");

function getGlassTemperature() {
  return Number(glassTempRange.value);
}

function updateDashboard() {
  maxDiff = 0;
  let maxZoneIndex = -1;

  for (let index = 0; index < zoneNames.length; index++) {
    const leftValue = leftTemps[index];
    const rightValue = rightTemps[index];
    const difference = Math.abs(leftValue - rightValue);

    if (difference > maxDiff) {
      maxDiff = difference;
      maxZoneIndex = index;
    }

    const leftDisplayValue = displayMode === "asymmetry" ? difference : leftValue;
    const rightDisplayValue = displayMode === "asymmetry" ? difference : rightValue;
    document.getElementById(`left-temp-${index}`).textContent = `${leftDisplayValue.toFixed(1)}°`;
    document.getElementById(`right-temp-${index}`).textContent = `${rightDisplayValue.toFixed(1)}°`;

    document.querySelectorAll(`.foot-region[data-zone="${index}"]`).forEach((region) => {
      region.classList.remove("warn", "high", "selected", "thermal-cool", "thermal-mild", "thermal-warm", "thermal-hot");
      if (difference >= 2.2) region.classList.add("high");
      else if (difference >= 1.5) region.classList.add("warn");
      if (index === selectedZoneIndex) region.classList.add("selected");

      if (displayMode === "temperature") {
        const zoneTemp = region.dataset.foot === "left" ? leftValue : rightValue;
        const heatClass = zoneTemp < 31 ? "thermal-cool" : zoneTemp < 32 ? "thermal-mild" : zoneTemp < 33 ? "thermal-warm" : "thermal-hot";
        region.classList.add(heatClass);
      }
    });
  }

  feetContainer.classList.toggle("temperature-view", displayMode === "temperature");

  const thresholdCrossed = maxDiff >= 2.2;
  const confirmedHighRisk = thresholdCrossed && previousDayCheck.checked;
  const glassTemperature = getGlassTemperature();
  const glassOverheated = glassTemperature >= 40;

  if (confirmedHighRisk) {
    currentRiskLevel = "danger";
    riskBanner.className = "risk-banner risk-danger";
    riskTitle.textContent = "High risk · 2 days";
    riskMessage.textContent = "ΔT ≥ 2.2°C · light support locked · seek clinical advice";
  } else if (thresholdCrossed) {
    currentRiskLevel = "warning";
    riskBanner.className = "risk-banner risk-warning";
    riskTitle.textContent = "Threshold exceeded · confirm";
    riskMessage.textContent = "ΔT ≥ 2.2°C · support locked · check again tomorrow";
  } else if (maxDiff >= 1.5) {
    currentRiskLevel = "warning";
    riskBanner.className = "risk-banner risk-warning";
    riskTitle.textContent = "Monitor and recheck";
    riskMessage.textContent = "ΔT 1.5–2.1°C · rest · check again tomorrow";
  } else {
    currentRiskLevel = "normal";
    riskBanner.className = "risk-banner risk-normal";
    riskTitle.textContent = "Routine · normal";
    riskMessage.textContent = "ΔT < 1.5°C · routine support may be considered";
  }

  maxDiffValue.textContent = `${maxDiff.toFixed(1)} °C`;
  hotspotZone.textContent = maxZoneIndex >= 0 && maxDiff >= 1.5
    ? `${zoneNames[maxZoneIndex]} (${maxDiff.toFixed(1)}°C)`
    : "Yok";

  const selectedLeft = leftTemps[selectedZoneIndex];
  const selectedRight = rightTemps[selectedZoneIndex];
  selectedZoneTitle.textContent = zoneNames[selectedZoneIndex];
  inspLeftTemp.textContent = `${selectedLeft.toFixed(1)}°C`;
  inspRightTemp.textContent = `${selectedRight.toFixed(1)}°C`;
  inspDiffTemp.textContent = `${Math.abs(selectedLeft - selectedRight).toFixed(1)}°C`;

  glassTempValue.textContent = `${glassTemperature.toFixed(1)}°C`;
  glassTempOutput.value = `${glassTemperature.toFixed(1)}°C`;
  glassTempCondition.textContent = glassOverheated ? "THERMAL CUTOFF ACTIVE" : "within limit";
  glassTempBadge.classList.toggle("tag-hot", glassOverheated);
  glassTempBadge.classList.toggle("tag-green", !glassOverheated);

  if (currentRiskLevel !== "normal" || glassOverheated) {
    if (footPressureCheck.checked || countdownInterval) {
      footPressureCheck.checked = false;
      stopTherapy();
    }
  }

  if (confirmedHighRisk) therapyPermission.textContent = "Locked · high risk";
  else if (thresholdCrossed) therapyPermission.textContent = "Locked · recheck required";
  else if (currentRiskLevel === "warning") therapyPermission.textContent = "Pause · recheck tomorrow";
  else if (glassOverheated) therapyPermission.textContent = "Paused · surface too warm";
  else if (!padRemoved) therapyPermission.textContent = "Scan pad in place";
  else if (!footPressureCheck.checked) therapyPermission.textContent = "Awaiting foot contact";
  else therapyPermission.textContent = "Ready · 200 s";

  if (!countdownInterval) {
    ledStatusText.textContent = confirmedHighRisk
      ? "Locked · high-risk reading"
      : thresholdCrossed
        ? "Locked · threshold exceeded"
        : glassOverheated
          ? "Paused · surface too warm"
          : padRemoved && footPressureCheck.checked
            ? "Contact confirmed · ready"
            : "Light support off · awaiting contact";
  }
}

function renderTherapyProgress() {
  const elapsedSeconds = 200 - remainingSeconds;
  const progressPercent = (elapsedSeconds / 200) * 100;
  const deliveredDose = elapsedSeconds * 0.03;
  timerText.textContent = String(remainingSeconds);
  therapyProgress.style.width = `${progressPercent}%`;
  doseValue.textContent = `${deliveredDose.toFixed(2)} / 6.00 J/cm²`;
}

function startTherapy() {
  const canStart = padRemoved && footPressureCheck.checked && currentRiskLevel === "normal" && getGlassTemperature() < 40;
  if (!canStart || countdownInterval) return;

  if (sessionComplete) {
    remainingSeconds = 200;
    sessionComplete = false;
  }

  ledStatusText.textContent = "Light support active · 660 nm + 850 nm";
  ledIndicator.className = "led-on";
  feetContainer.classList.add("led-active");
  therapyPermission.textContent = "Aktif · doz uygulanıyor";
  countdownInterval = window.setInterval(() => {
    if (remainingSeconds > 0) {
      remainingSeconds--;
      renderTherapyProgress();
      return;
    }

    window.clearInterval(countdownInterval);
    countdownInterval = null;
    sessionComplete = true;
    footPressureCheck.checked = false;
    ledStatusText.textContent = "Session complete · target dose reached";
    ledIndicator.className = "led-off";
    feetContainer.classList.remove("led-active");
    therapyPermission.textContent = "Complete · ready to restart";
  }, 1000);
}

function stopTherapy(resetSession = true) {
  if (countdownInterval) window.clearInterval(countdownInterval);
  countdownInterval = null;
  ledIndicator.className = "led-off";
  feetContainer.classList.remove("led-active");

  if (resetSession) {
    remainingSeconds = 200;
    sessionComplete = false;
    renderTherapyProgress();
  }
}

document.querySelectorAll(".foot-region").forEach((region) => {
  const footName = region.dataset.foot === "left" ? "Left" : "Right";
  const zoneIndex = Number(region.dataset.zone);
  region.setAttribute("tabindex", "0");
  region.setAttribute("role", "button");
  region.setAttribute("aria-label", `${footName} foot, ${zoneNames[zoneIndex]} zone`);

  const selectZone = () => {
    selectedZoneIndex = zoneIndex;
    updateDashboard();
  };

  region.addEventListener("click", selectZone);
  region.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      selectZone();
    }
  });
});

document.getElementById("heatLeftBtn").addEventListener("click", () => {
  leftTemps[selectedZoneIndex] = Number((leftTemps[selectedZoneIndex] + 1.2).toFixed(1));
  updateDashboard();
});

document.getElementById("heatRightBtn").addEventListener("click", () => {
  rightTemps[selectedZoneIndex] = Number((rightTemps[selectedZoneIndex] + 1.2).toFixed(1));
  updateDashboard();
});

document.querySelectorAll(".scenario-btn").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".scenario-btn").forEach((scenarioButton) => {
      scenarioButton.classList.remove("active");
      scenarioButton.setAttribute("aria-pressed", "false");
    });
    button.classList.add("active");
    button.setAttribute("aria-pressed", "true");

    const mode = button.dataset.mode;
    leftTemps = [...presetScenarios[mode].left];
    rightTemps = [...presetScenarios[mode].right];
    previousDayCheck.checked = mode === "danger";
    footPressureCheck.checked = false;
    stopTherapy();
    updateDashboard();
  });
});

togglePadBtn.addEventListener("click", () => {
  padRemoved = !padRemoved;
  glassControls.classList.toggle("open", padRemoved);
  feetContainer.classList.toggle("glass-mode", padRemoved);
  layerStatus.textContent = padRemoved ? "GLASS OPEN" : "PAD ACTIVE";
  layerStatus.className = padRemoved ? "tag tag-red" : "tag tag-blue";
  padButtonText.textContent = padRemoved ? "Replace scan pad" : "Lift pad · reveal glass";

  if (!padRemoved) {
    footPressureCheck.checked = false;
    stopTherapy();
  }
  updateDashboard();
});

footPressureCheck.addEventListener("change", () => {
  if (footPressureCheck.checked) {
    if (!padRemoved || currentRiskLevel !== "normal" || getGlassTemperature() >= 40) {
      footPressureCheck.checked = false;
      updateDashboard();
      return;
    }
    startTherapy();
  } else {
    stopTherapy();
    updateDashboard();
  }
});

previousDayCheck.addEventListener("change", updateDashboard);
glassTempRange.addEventListener("input", updateDashboard);

document.querySelectorAll(".map-mode-btn").forEach((button) => {
  button.addEventListener("click", () => {
    displayMode = button.dataset.mapMode;
    document.querySelectorAll(".map-mode-btn").forEach((modeButton) => {
      const active = modeButton === button;
      modeButton.classList.toggle("active", active);
      modeButton.setAttribute("aria-pressed", String(active));
    });
    updateDashboard();
  });
});

document.querySelectorAll(".scenario-btn").forEach((button) => {
  button.setAttribute("aria-pressed", String(button.classList.contains("active")));
});

const revealElements = document.querySelectorAll(".clinical-note, .phase-card, .spec-card, .workplan-item, .section-eyebrow");
if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  revealElements.forEach((element) => {
    element.classList.add("reveal-on-scroll");
    revealObserver.observe(element);
  });
} else {
  revealElements.forEach((element) => element.classList.add("is-visible"));
}

renderTherapyProgress();
updateDashboard();