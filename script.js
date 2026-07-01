(function () {
  "use strict";

  const questions = [
    ["sector", "¿A qué sector pertenece la tarea o consulta registrada?", "Cualitativa nominal"],
    ["rangoEdad", "¿En qué rango de edad se encuentra la persona encuestada?", "Cualitativa ordinal"],
    ["antiguedadLaboral", "¿Cuánta antigüedad laboral tiene en años?", "Cuantitativa discreta"],
    ["canalAtencion", "¿Cuál es el canal de atención más utilizado?", "Cualitativa nominal"],
    ["consultasDia", "¿Cuántas consultas o tareas atiende por día?", "Cuantitativa discreta"],
    ["horasHerramientas", "¿Cuántas horas utiliza herramientas digitales durante la jornada?", "Cuantitativa continua"],
    ["herramientasDia", "¿Cuántas herramientas digitales usa por día?", "Cuantitativa discreta"],
    ["problemasRecurrentes", "¿Con qué frecuencia aparecen problemas recurrentes?", "Cualitativa ordinal"],
    ["dificultadOperativa", "¿Cuál es la principal dificultad operativa?", "Cualitativa nominal"],
    ["satisfaccion", "¿Qué nivel de satisfacción tiene con las herramientas digitales?", "Cuantitativa ordinal"]
  ];

  const customOrders = {
    rangoEdad: ["18-25", "26-35", "36-45", "46-55", "56 o más"],
    problemasRecurrentes: ["Raros", "Ocasionales", "Frecuentes", "Muy frecuentes"],
    satisfaccion: ["1", "2", "3", "4", "5"]
  };

  const palette = ["#334155", "#4F7C68", "#B7791F", "#C70808", "#6B7280", "#9E0B0B", "#5B8C96", "#8A6F3D", "#64748B", "#D32F2F"];
  const data = Array.isArray(window.respuestas) ? window.respuestas : [];

  document.addEventListener("DOMContentLoaded", function () {
    renderQuestions();
    renderKpis();
    renderCharts();
    renderFrequencyTables();
    renderStatsTable();
    renderInsights();
  });

  function byId(id) {
    return document.getElementById(id);
  }

  function setText(id, value) {
    const element = byId(id);
    if (element) {
      element.textContent = value;
    }
  }

  function setHtml(id, value) {
    const element = byId(id);
    if (element) {
      element.innerHTML = value;
    }
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function renderQuestions() {
    setHtml("questionsTable", questions.map(function (row) {
      return "<tr><td>" + escapeHtml(row[0]) + "</td><td>" + escapeHtml(row[1]) + "</td><td>" + escapeHtml(row[2]) + "</td></tr>";
    }).join(""));
  }

  function renderKpis() {
    const sectorTop = topCategory("sector");

    setText("heroTotal", data.length);
    setText("kpiTotal", data.length);
    setText("kpiSector", sectorTop.label + " (" + sectorTop.count + ")");
    setText("kpiConsultas", formatNumber(mean(values("consultasDia"))));
    setText("kpiHoras", formatNumber(mean(values("horasHerramientas"))));
    setText("kpiSatisfaccion", formatNumber(mean(values("satisfaccion"))) + " / 5");
  }

  const _charts = {};

  function renderCharts() {
    if (typeof Chart === "undefined") {
      setText("dashboardInsight", "Los gráficos requieren conexión al CDN de Chart.js. Las tablas y cálculos permanecen disponibles.");
      return;
    }

    renderSectorChart();
    renderChannelsChart();
    renderOperationalLoadChart();
    renderDifficultiesChart();
    renderSatisfactionChart();
    makeScatter("scatterChart");
    renderBoxplotSummary();
    renderCentralTendencyCards();
  }

  function safeChart(id, config) {
    if (_charts[id]) {
      _charts[id].destroy();
    }
    const canvas = byId(id);
    if (!canvas) return;
    _charts[id] = new Chart(canvas, config);
  }

  function renderSectorChart() {
    safeChart("sectorChart", {
      type: "bar",
      data: {
        labels: chartLabels(frequency("sector")),
        datasets: [{ label: "Cantidad de respuestas", data: chartCounts(frequency("sector")), backgroundColor: palette.slice(0, 5), borderRadius: 6 }]
      },
      options: barOptions()
    });
  }

  function renderChannelsChart() {
    safeChart("canalChart", {
      type: "doughnut",
      data: {
        labels: chartLabels(frequency("canalAtencion")),
        datasets: [{ data: chartCounts(frequency("canalAtencion")), backgroundColor: palette, borderWidth: 2, borderColor: "#ffffff" }]
      },
      options: doughnutOptions()
    });
  }

  function renderOperationalLoadChart() {
    const data = groupedConsultas();
    safeChart("consultasChart", {
      type: "line",
      data: {
        labels: chartLabels(data),
        datasets: [{
          label: "Cantidad de respuestas",
          data: chartCounts(data),
          borderColor: palette[2],
          backgroundColor: palette[2] + "22",
          fill: true,
          tension: 0.3,
          pointBackgroundColor: palette[2],
          pointBorderColor: "#ffffff",
          pointBorderWidth: 2,
          pointRadius: 6,
          pointHoverRadius: 9
        }]
      },
      options: Object.assign({}, barOptions(), {
        elements: { line: { borderWidth: 3 } },
        scales: {
          y: { beginAtZero: true, ticks: { precision: 0 } },
          x: { title: { display: true, text: "Rango de consultas/tareas por día" } }
        }
      })
    });
  }

  function renderDifficultiesChart() {
    const opts = barOptions();
    opts.indexAxis = "y";
    opts.scales = {
      x: { beginAtZero: true, ticks: { precision: 0 } }
    };
    safeChart("dificultadChart", {
      type: "bar",
      data: {
        labels: chartLabels(frequency("dificultadOperativa")),
        datasets: [{ label: "Cantidad de respuestas", data: chartCounts(frequency("dificultadOperativa")), backgroundColor: palette[4], borderRadius: 6 }]
      },
      options: opts
    });
  }

  function renderSatisfactionChart() {
    const freq = frequency("satisfaccion");
    const satisfechos = freq.filter(function (d) { return Number(d.label) >= 4; }).reduce(function (s, d) { return s + d.count; }, 0);
    const noSatisfechos = freq.filter(function (d) { return Number(d.label) < 4; }).reduce(function (s, d) { return s + d.count; }, 0);
    safeChart("satisfaccionChart", {
      type: "doughnut",
      data: {
        labels: ["Satisfecho (4-5)", "No satisfecho (1-3)"],
        datasets: [{
          data: [satisfechos, noSatisfechos],
          backgroundColor: [palette[1], palette[5]],
          borderWidth: 2,
          borderColor: "#ffffff"
        }]
      },
      options: Object.assign({}, doughnutOptions(), {
        cutout: "60%",
        plugins: {
          legend: { position: "bottom" },
          tooltip: {
            callbacks: {
              label: function (context) {
                return context.label + ": " + context.raw + " (" + getPercent(context.raw) + ")";
              }
            }
          }
        }
      })
    });
  }

  function renderFrequencyTables() {
    fillFrequency("freqSector", frequency("sector"));
    fillFrequency("freqEdad", frequency("rangoEdad"));
    fillFrequency("freqCanal", frequency("canalAtencion"));
    fillFrequency("freqProblemas", frequency("problemasRecurrentes"));
    fillFrequency("freqDificultad", frequency("dificultadOperativa"));
  }

  function renderStatsTable() {
    const variables = [
      ["Antigüedad laboral", "antiguedadLaboral"],
      ["Consultas/tareas atendidas por día", "consultasDia"],
      ["Horas usando herramientas digitales", "horasHerramientas"],
      ["Cantidad de herramientas usadas por día", "herramientasDia"],
      ["Nivel de satisfacción", "satisfaccion"]
    ];

    setHtml("statsTable", variables.map(function (item) {
      const stats = describe(values(item[1]));
      return "<tr>" +
        "<td>" + escapeHtml(item[0]) + "</td>" +
        "<td>" + formatNumber(stats.media) + "</td>" +
        "<td>" + formatNumber(stats.mediana) + "</td>" +
        "<td>" + stats.moda.map(formatNumber).join(", ") + "</td>" +
        "<td>" + formatNumber(stats.minimo) + "</td>" +
        "<td>" + formatNumber(stats.maximo) + "</td>" +
        "<td>" + formatNumber(stats.rango) + "</td>" +
        "<td>" + formatNumber(stats.varianza) + "</td>" +
        "<td>" + formatNumber(stats.desvio) + "</td>" +
        "<td>" + formatNumber(stats.cv) + "%</td>" +
        "</tr>";
    }).join(""));
  }

  function renderInsights() {
    const sectorTop = topCategory("sector");
    const edadTop = topCategory("rangoEdad");
    const canalTop = topCategory("canalAtencion");
    const problemasTop = topCategory("problemasRecurrentes");
    const dificultadTop = topCategory("dificultadOperativa");
    const satisfaccion = describe(values("satisfaccion"));

    setText("dashboardInsight",
      "El sector con mayor participación es " + sectorTop.label + " y el rango de edad más frecuente es " +
      edadTop.label + ". Estos valores permiten ubicar la composición principal de la muestra y contextualizar la lectura de los indicadores."
    );

    setText("sampleInsight",
      "La muestra se compone de 37 respuestas distribuidas entre los sectores Técnicos, Redes, Sistemas, Secretarías y Cámaras. La mayor participación corresponde a las áreas con mayor carga operativa diaria, lo cual permite observar con más claridad dónde se concentran las consultas y tareas internas."
    );

    setText("canalInsight",
      "El análisis de los canales permite identificar cómo ingresan o se gestionan las solicitudes dentro del área tecnológica. La presencia de atención presencial, teléfono interno, mail institucional y sistema/portal muestra una dinámica mixta, donde conviven canales formales y consultas directas."
    );

    setText("cargaInsight",
      "La cantidad de consultas o tareas atendidas por día permite aproximar la carga operativa de cada sector. A su vez, las horas de uso de herramientas digitales muestran qué tan dependiente es el trabajo diario de sistemas, plataformas internas y recursos digitales."
    );

    setText("problemasInsight",
      "La frecuencia de problemas recurrentes permite reconocer qué tan seguido aparecen obstáculos en el trabajo diario. En la muestra predomina la categoría " +
      problemasTop.label + " y la dificultad operativa más mencionada es " + dificultadTop.label +
      ". Estos datos ayudan a detectar puntos de mejora vinculados con fallas técnicas, conectividad, errores del sistema, validaciones o falta de información."
    );

    setText("satisfaccionInsight",
      "El nivel de satisfacción resume la percepción general sobre las herramientas digitales utilizadas. Al tratarse de una escala ordinal, se observa especialmente la moda (" +
      satisfaccion.moda.map(formatNumber).join(", ") + ") y la mediana (" + formatNumber(satisfaccion.mediana) +
      "), aunque el promedio también se utiliza como referencia general para interpretar la tendencia de la muestra (" + formatNumber(satisfaccion.media) + ")."
    );

    setText("statsInsight",
      "Las medidas de tendencia central permiten resumir valores típicos de la muestra, mientras que las medidas de dispersión muestran cuánto varían los datos respecto del promedio. El coeficiente de variación ayuda a comparar la dispersión relativa entre variables cuantitativas."
    );

    setText("finalConclusion",
      "A partir de la muestra analizada, se observa que la carga operativa se concentra principalmente en sectores vinculados al soporte técnico, redes y sistemas. Los canales de atención reflejan una dinámica mixta entre atención presencial, teléfono interno, mail institucional y sistema/portal. Las dificultades operativas identificadas permiten reconocer puntos de mejora relacionados con fallas técnicas, conectividad, errores de sistema, validaciones e información incompleta. En conjunto, el análisis estadístico descriptivo permite interpretar la distribución del trabajo y detectar áreas con mayor demanda dentro de la división tecnológica."
    );
  }

  function values(field) {
    return data.map(function (item) {
      return Number(item[field]);
    }).filter(function (value) {
      return Number.isFinite(value);
    });
  }

  function mean(list) {
    if (!list.length) {
      return 0;
    }
    return list.reduce(function (sum, value) {
      return sum + value;
    }, 0) / list.length;
  }

  function median(list) {
    if (!list.length) {
      return 0;
    }
    const sorted = list.slice().sort(function (a, b) {
      return a - b;
    });
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  }

  function mode(list) {
    if (!list.length) {
      return [];
    }
    const counts = new Map();
    list.forEach(function (value) {
      counts.set(value, (counts.get(value) || 0) + 1);
    });
    const max = Math.max.apply(null, Array.from(counts.values()));
    return Array.from(counts.entries())
      .filter(function (entry) {
        return entry[1] === max;
      })
      .map(function (entry) {
        return Number(entry[0]);
      })
      .sort(function (a, b) {
        return a - b;
      });
  }

  function describe(list) {
    if (!list.length) {
      return { media: 0, mediana: 0, moda: [], minimo: 0, maximo: 0, rango: 0, varianza: 0, desvio: 0, cv: 0 };
    }

    const avg = mean(list);
    const variance = list.length > 1
      ? list.reduce(function (sum, value) {
          return sum + Math.pow(value - avg, 2);
        }, 0) / (list.length - 1)
      : 0;
    const min = Math.min.apply(null, list);
    const max = Math.max.apply(null, list);
    const deviation = Math.sqrt(variance);

    return {
      media: avg,
      mediana: median(list),
      moda: mode(list),
      minimo: min,
      maximo: max,
      rango: max - min,
      varianza: variance,
      desvio: deviation,
      cv: avg === 0 ? 0 : (deviation / avg) * 100
    };
  }

  function frequency(field) {
    const counts = {};
    data.forEach(function (item) {
      const key = String(item[field]);
      counts[key] = (counts[key] || 0) + 1;
    });

    return Object.keys(counts).map(function (label) {
      return { label: label, count: counts[label], percent: data.length ? (counts[label] / data.length) * 100 : 0 };
    }).sort(function (a, b) {
      if (customOrders[field]) {
        const orderA = customOrders[field].indexOf(a.label);
        const orderB = customOrders[field].indexOf(b.label);
        return normalizeOrder(orderA) - normalizeOrder(orderB);
      }
      return b.count - a.count || a.label.localeCompare(b.label);
    });
  }

  function groupedConsultas() {
    const groups = [
      { label: "3 a 6", min: 3, max: 6, count: 0 },
      { label: "7 a 10", min: 7, max: 10, count: 0 },
      { label: "11 a 14", min: 11, max: 14, count: 0 },
      { label: "15 a 18", min: 15, max: 18, count: 0 }
    ];

    values("consultasDia").forEach(function (value) {
      const group = groups.find(function (item) {
        return value >= item.min && value <= item.max;
      });
      if (group) {
        group.count += 1;
      }
    });

    return groups.map(function (group) {
      return { label: group.label, count: group.count, percent: data.length ? (group.count / data.length) * 100 : 0 };
    });
  }

  function normalizeOrder(value) {
    return value === -1 ? Number.MAX_SAFE_INTEGER : value;
  }

  function topCategory(field) {
    const rows = frequency(field).slice().sort(function (a, b) {
      return b.count - a.count || a.label.localeCompare(b.label);
    });
    return rows[0] || { label: "-", count: 0, percent: 0 };
  }

  function fillFrequency(targetId, rows) {
    setHtml(targetId, rows.map(function (row) {
      return "<tr><td>" + escapeHtml(row.label) + "</td><td>" + row.count + "</td><td>" + formatNumber(row.percent) + "%</td></tr>";
    }).join(""));
  }

  function chartLabels(rows) {
    return rows.map(function (row) {
      return row.label;
    });
  }

  function chartCounts(rows) {
    return rows.map(function (row) {
      return row.count;
    });
  }

  function getPercent(count) {
    return data.length ? ((count / data.length) * 100).toFixed(1) + "%" : "0%";
  }

  function makeScatter(id) {
    const element = byId(id);
    if (!element) {
      return;
    }

    new Chart(element, {
      type: "scatter",
      data: {
        datasets: [{
          label: "Respuesta",
          data: data.map(function (item) {
            return {
              x: item.horasHerramientas,
              y: item.consultasDia,
              sector: item.sector
            };
          }),
          pointRadius: 8,
          pointHoverRadius: 11,
          pointHitRadius: 18,
          backgroundColor: "rgba(199, 8, 8, 0.72)",
          borderColor: "#9E0B0B",
          borderWidth: 1.5
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "nearest", axis: "xy", intersect: false },
        animation: { duration: 450, easing: "easeOutQuart" },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function (context) {
                const raw = context.raw;
                return [
                  "Sector: " + raw.sector,
                  "Horas digitales: " + raw.x,
                  "Consultas/tareas: " + raw.y
                ];
              }
            }
          }
        },
        scales: {
          x: { title: { display: true, text: "Horas usando herramientas digitales" } },
          y: { title: { display: true, text: "Consultas/tareas por día" }, beginAtZero: true }
        }
      }
    });
  }

  function doughnutOptions() {
    return {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "nearest", axis: "xy", intersect: false },
      animation: { duration: 450, easing: "easeOutQuart" },
      plugins: {
        legend: { position: "bottom" },
        tooltip: {
          callbacks: {
            label: function (context) {
              const label = context.label || "";
              const value = context.raw;
              return label + ": " + value + " respuestas (" + getPercent(value) + ")";
            }
          }
        }
      }
    };
  }

  function barOptions() {
    return {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "nearest", axis: "xy", intersect: false },
      animation: { duration: 450, easing: "easeOutQuart" },
      plugins: {
        legend: { position: "bottom" },
        tooltip: {
          callbacks: {
            title: function (items) {
              return items.length ? items[0].label : "";
            },
            label: function (context) {
              const value = context.raw;
              return "Respuestas: " + value + " (" + getPercent(value) + ")";
            }
          }
        }
      },
      scales: {
        y: { beginAtZero: true, ticks: { precision: 0 } }
      }
    };
  }

  function formatNumber(value) {
    return Number(value).toLocaleString("es-AR", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    });
  }

  function quartiles(list) {
    if (!list.length) {
      return { min: 0, q1: 0, median: 0, q3: 0, max: 0, iqr: 0 };
    }
    const sorted = list.slice().sort(function (a, b) { return a - b; });
    var mid = Math.floor(sorted.length / 2);
    var lowerHalf, upperHalf;
    if (sorted.length % 2 === 0) {
      lowerHalf = sorted.slice(0, mid);
      upperHalf = sorted.slice(mid);
    } else {
      lowerHalf = sorted.slice(0, mid);
      upperHalf = sorted.slice(mid + 1);
    }
    var q1 = median(lowerHalf);
    var q3 = median(upperHalf);
    return {
      min: sorted[0],
      q1: q1,
      median: median(sorted),
      q3: q3,
      max: sorted[sorted.length - 1],
      iqr: q3 - q1
    };
  }

  function renderBoxplotSummary() {
    var vals = values("satisfaccion");
    if (!vals.length) return;
    var q = quartiles(vals);
    var range = q.max - q.min || 1;

    var leftPct = ((q.q1 - q.min) / range) * 100;
    var boxWidthPct = ((q.q3 - q.q1) / range) * 100;
    var medianPct = ((q.median - q.min) / range) * 100;

    setText("boxplotMin", formatNumber(q.min));
    setText("boxplotQ1", "Q1: " + formatNumber(q.q1));
    setText("boxplotMedianLabel", "Med: " + formatNumber(q.median));
    setText("boxplotQ3", "Q3: " + formatNumber(q.q3));
    setText("boxplotMax", formatNumber(q.max));

    var boxEl = byId("boxplotBox");
    if (boxEl) {
      boxEl.style.left = leftPct + "%";
      boxEl.style.width = boxWidthPct + "%";
    }

    var medianEl = byId("boxplotMedian");
    if (medianEl) {
      medianEl.style.left = medianPct + "%";
    }

    var whiskerStart = byId("whiskerStart");
    var whiskerEnd = byId("whiskerEnd");
    if (whiskerStart) whiskerStart.style.left = "0%";
    if (whiskerEnd) whiskerEnd.style.left = "100%";
  }

  function renderCentralTendencyCards() {
    var vals = values("satisfaccion");
    if (!vals.length) return;
    var stats = describe(vals);
    setText("tendencyMean", formatNumber(stats.media));
    setText("tendencyMedian", formatNumber(stats.mediana));
    setText("tendencyMode", stats.moda.map(formatNumber).join(", "));
  }
})();
