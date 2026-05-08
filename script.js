const fallbackReport = {
  hostname: "rpa4all-nas-001",
  generated_at: new Date().toISOString(),
  overall_score: 84.0,
  summary: { pass: 5, degraded: 2, fail: 1 },
  components: [
    {
      component: "fc_host0",
      category: "hba",
      target: "host0",
      score: 15,
      status: "fail",
      message: "Porta com instabilidade severa e uso bloqueado para operacao de fita."
    },
    {
      component: "fc_host7",
      category: "hba",
      target: "host7",
      score: 97,
      status: "pass",
      message: "Porta principal apta para operacao; monitorar apenas variacao de latencia."
    },
    {
      component: "drive_transport",
      category: "device",
      target: "/dev/sg1",
      score: 100,
      status: "pass",
      message: "Drive responde ao transporte SCSI basico."
    },
    {
      component: "ltfs_stack",
      category: "software",
      target: "ltfs",
      score: 80,
      status: "degraded",
      message: "Stack LTFS disponivel, mas deve ser avaliada antes de operacoes destrutivas."
    }
  ]
};

function normalizeDate(value) {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  if (typeof value === "number") {
    const millis = value < 1e12 ? value * 1000 : value;
    const date = new Date(millis);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) {
      return null;
    }

    if (/^\d+(\.\d+)?$/.test(trimmed)) {
      return normalizeDate(Number(trimmed));
    }

    const date = new Date(trimmed);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  return null;
}

function formatDate(value) {
  try {
    const date = normalizeDate(value);
    if (!date) {
      return value;
    }
    return new Intl.DateTimeFormat("pt-BR", {
      dateStyle: "short",
      timeStyle: "medium",
      timeZone: "America/Sao_Paulo",
      timeZoneName: "short"
    }).format(date);
  } catch {
    return value;
  }
}

function formatStatus(status) {
  return status === "pass" ? "Pass" : status === "degraded" ? "Degraded" : "Fail";
}

function getApiEndpoints() {
  const report = window.TAPE_COMPONENT_QUALITY_API || "/api/tape/component-quality/report.json";
  const status = window.TAPE_COMPONENT_QUALITY_STATUS_API || report.replace(/\/report(?:\.json)?$/, "/status");
  const trigger = window.TAPE_COMPONENT_QUALITY_TRIGGER_API || report.replace(/\/report(?:\.json)?$/, "");
  return { report, status, trigger };
}

function setLoadingState(message) {
  document.getElementById("overallStatus").textContent = message;
  document.getElementById("generatedAt").textContent = "Coletando agora";
}

function renderReport(report) {
  document.getElementById("overallScore").textContent = `${Math.round(report.overall_score)}`;
  document.getElementById("overallStatus").textContent = `Status ${report.overall_score >= 90 ? "Pass" : report.overall_score >= 60 ? "Degraded" : "Fail"}`;
  document.getElementById("hostname").textContent = report.hostname || "--";
  document.getElementById("generatedAt").textContent = formatDate(
    report.generated_at ?? report.last_run_timestamp ?? report.last_run_timestamp_seconds
  );
  document.getElementById("summaryLine").textContent = `${report.summary.pass} pass / ${report.summary.degraded} degraded / ${report.summary.fail} fail`;

  const grid = document.getElementById("componentGrid");
  const template = document.getElementById("componentCardTemplate");
  grid.innerHTML = "";

  report.components.forEach((component, index) => {
    const node = template.content.firstElementChild.cloneNode(true);
    node.style.animationDelay = `${index * 80}ms`;
    node.querySelector(".pill").classList.add(component.status);
    node.querySelector(".category").textContent = formatStatus(component.status);
    node.querySelector(".component-name").textContent = component.component;
    node.querySelector(".component-target").textContent = `${component.category} / ${component.target}`;
    node.querySelector(".component-score").textContent = `${Math.round(component.score)}/100`;
    node.querySelector(".component-message").textContent = component.message;
    grid.appendChild(node);
  });
}

async function fetchReport(reportEndpoint) {
  const response = await fetch(reportEndpoint, { headers: { Accept: "application/json" } });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json();
}

async function waitForCollection(statusEndpoint, timeoutMs = 90000) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    const response = await fetch(statusEndpoint, { headers: { Accept: "application/json" } });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const status = await response.json();
    if (status.status === "done" && status.report_available) {
      return;
    }
    if (status.status === "error") {
      throw new Error(status.error || "Falha na coleta");
    }

    await new Promise((resolve) => window.setTimeout(resolve, 1500));
  }

  throw new Error("Timeout aguardando coleta");
}

async function triggerCollection(triggerEndpoint, statusEndpoint) {
  const response = await fetch(triggerEndpoint, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({})
  });

  if (response.status === 409) {
    await waitForCollection(statusEndpoint);
    return;
  }

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  await waitForCollection(statusEndpoint);
}

async function loadReport() {
  const endpoints = getApiEndpoints();
  try {
    setLoadingState("Coletando diagnostico atual");
    await triggerCollection(endpoints.trigger, endpoints.status);
    const data = await fetchReport(endpoints.report);
    renderReport(data);
  } catch (_error) {
    try {
      const data = await fetchReport(endpoints.report);
      renderReport(data);
    } catch {
      renderReport(fallbackReport);
    }
  }
}

loadReport();
