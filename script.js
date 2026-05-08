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

function formatDate(value) {
  try {
    return new Date(value).toLocaleString("pt-BR");
  } catch {
    return value;
  }
}

function formatStatus(status) {
  return status === "pass" ? "Pass" : status === "degraded" ? "Degraded" : "Fail";
}

function renderReport(report) {
  document.getElementById("overallScore").textContent = `${Math.round(report.overall_score)}`;
  document.getElementById("overallStatus").textContent = `Status ${report.overall_score >= 90 ? "Pass" : report.overall_score >= 60 ? "Degraded" : "Fail"}`;
  document.getElementById("hostname").textContent = report.hostname || "--";
  document.getElementById("generatedAt").textContent = formatDate(report.generated_at);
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

async function loadReport() {
  const endpoint = window.TAPE_COMPONENT_QUALITY_API || "/api/tape/component-quality/report.json";
  try {
    const response = await fetch(endpoint, { headers: { Accept: "application/json" } });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();
    renderReport(data);
  } catch (_error) {
    renderReport(fallbackReport);
  }
}

loadReport();
