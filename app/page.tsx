"use client";

import LeadCaptureForm from "./LeadCaptureForm";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { calculateWorkload } from "@/lib/engine";
import type { TaskType, QualityRequirement, WorkloadLine } from "@/lib/engine";
import { MODELS, getModel } from "@/lib/pricing/models";
import { evaluateModelQuality } from "@/lib/engine/quality";

const taskLabels: Record<TaskType, string> = {
  chat: "Chat & assistance",
  classification: "Classification",
  summarisation: "Summarisation",
  code: "Code generation",
  rag: "RAG / knowledge retrieval",
  agentic: "Agentic workflows",
};

const qualityLabels: Record<QualityRequirement, string> = {
  frontier: "Frontier quality",
  good_enough: "Balanced quality",
  cheapest: "Cost first",
};

const initialLine: WorkloadLine = {
  id: "primary-workload",
  modelId: MODELS.find((model) => model.tier === 1)?.id ?? MODELS[0].id,
  requestsPerMonth: 250_000,
  inputTokens: 1_200,
  outputTokens: 350,
  task: "chat",
  quality: "good_enough",
  prefixShare: 0.35,
  batchableShare: 0.15,
};

function makeReportId(): string {
  // 12 chars from time + random, URL-safe. Stable per saved workspace.
  const rand = Math.random().toString(36).slice(2, 8);
  const stamp = Date.now().toString(36).slice(-6);
  return `${stamp}${rand}`;
}

function money(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value < 100 ? 2 : 0,
  }).format(Number.isFinite(value) ? value : 0);
}

function percent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

const STORAGE_KEY = "meterline.workloads.v1";

interface SavedWorkspace {
  lines: WorkloadLine[];
  selectedLineId: string;
  savedAt: string;
  reportId: string;
}

function readSavedWorkspace(): SavedWorkspace | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const saved = JSON.parse(raw) as Partial<SavedWorkspace>;

    if (!Array.isArray(saved.lines)) return null;

    const validLines = saved.lines.filter(
      (item): item is WorkloadLine =>
        Boolean(item) &&
        typeof item.id === "string" &&
        typeof item.modelId === "string" &&
        MODELS.some((model) => model.id === item.modelId)
    );

    if (validLines.length === 0) return null;

    const selectedLineId =
      typeof saved.selectedLineId === "string" &&
      validLines.some((item) => item.id === saved.selectedLineId)
        ? saved.selectedLineId
        : validLines[0].id;

    return {
      lines: validLines,
      selectedLineId,
      savedAt: typeof saved.savedAt === "string" ? saved.savedAt : "",
      reportId:
        typeof saved.reportId === "string" && saved.reportId.length >= 8
          ? saved.reportId
          : "",
    };
  } catch {
    return null;
  }
}

const subscribeToHydration = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export default function Home() {
  const [initialWorkspace] = useState<SavedWorkspace | null>(() =>
    typeof window === "undefined" ? null : readSavedWorkspace()
  );

  const workspaceLoaded = useSyncExternalStore(
    subscribeToHydration,
    getClientSnapshot,
    getServerSnapshot
  );

  const [lines, setLines] = useState<WorkloadLine[]>(
    () => initialWorkspace?.lines ?? [initialLine]
  );
  const [view, setView] = useState<"workspace" | "results">("workspace");
  const [selectedLineId, setSelectedLineId] = useState(
    () => initialWorkspace?.selectedLineId ?? initialLine.id
  );
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [reportId] = useState<string>(() => {
    if (typeof window === "undefined") return "";
    return initialWorkspace?.reportId || makeReportId();
  });

  const line = lines.find((item) => item.id === selectedLineId) ?? lines[0];

  // Advanced controls are derived from the selected workload so that each
  // workload owns and persists its own assumptions.
  const cacheMode = line.cacheMode ?? "implicit";
  const cacheInstances = line.explicitCache?.instancesPerMonth ?? 3;
  const retentionHours = line.explicitCache?.retentionHours ?? 6;

  const useObservedCacheRate = typeof line.cacheHitRate === "number";
  const cacheHitRate = Math.round((line.cacheHitRate ?? 0.9) * 100);

  const useRoutingOverride = typeof line.routableShare === "number";
  const routingShare = Math.round((line.routableShare ?? 0.4) * 100);

  const showCommitted = typeof line.committedDiscount === "number";
  const committedDiscount = Math.round((line.committedDiscount ?? 0) * 100);

  const effectiveLines = lines;

  // Persist workload changes without triggering React state updates in an effect.
  useEffect(() => {
    if (!workspaceLoaded) return;

    try {
      const snapshot: SavedWorkspace = {
        lines,
        selectedLineId,
        savedAt: new Date().toISOString(),
        reportId,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Storage may be full or disabled; calculations remain available in memory.
    }
  }, [workspaceLoaded, reportId, lines, selectedLineId]);

  const calculation = useMemo(() => {
    try {
      return { result: calculateWorkload(effectiveLines), error: "" };
    } catch (error) {
      return {
        result: null,
        error:
          error instanceof Error
            ? error.message
            : "Unable to calculate these workloads.",
      };
    }
  }, [effectiveLines]);

  const result = calculation.result;
  const activeResult = result?.lines.find((item) => item.lineId === line.id);
  const currentModel = getModel(line.modelId);
  const baseline = result?.stages.baseline ?? 0;
  const optimised = result?.stages.afterCommitted ?? 0;
  const savings = result?.monthlySavings ?? 0;
  const savingsRate = baseline > 0 ? Math.max(0, savings / baseline) : 0;

  function update<K extends keyof WorkloadLine>(key: K, value: WorkloadLine[K]) {
    setLines((previous) =>
      previous.map((item) =>
        item.id === selectedLineId ? { ...item, [key]: value } : item
      )
    );
  }

  function addWorkload() {
    const id = `workload-${Date.now()}`;
    const next: WorkloadLine = {
      ...initialLine,
      id,
      modelId: line.modelId,
      task: line.task,
      quality: line.quality,
    };
    setLines((previous) => [...previous, next]);
    setSelectedLineId(id);
  }

  function duplicateWorkload() {
    const id = `workload-${Date.now()}`;
    setLines((previous) => [...previous, { ...line, id }]);
    setSelectedLineId(id);
  }

  function removeWorkload() {
    if (lines.length <= 1) return;
    const remaining = lines.filter((item) => item.id !== selectedLineId);
    setLines(remaining);
    setSelectedLineId(remaining[0].id);
  }

  if (!workspaceLoaded) {
    return (
      <main className="app-shell">
        <section className="page-wrap" aria-live="polite">
          <p className="subtitle">Restoring workspace…</p>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Meterline home">
          <span className="brand-mark">
            <span />
          </span>
          <span>meterline</span>
          <span className="brand-tag">COST INTELLIGENCE</span>
        </a>
        <div className="topbar-right">
          <span className="live-dot" /> Local estimate
          <span className="save-status" aria-live="polite">
            {workspaceLoaded ? "Auto-save enabled" : "Restoring…"}
          </span>
          <span className="avatar">A</span>
        </div>
      </header>

      <section className="page-wrap" id="top">
        <div className="page-heading">
          <div>
            <div className="eyebrow">WORKSPACE / COST ANALYSIS</div>
            <h1>Understand your LLM spend.</h1>
            <p className="subtitle">
              Model your workload, compare optimisation levers, and see where the
              savings could come from.
            </p>
          </div>
          <div className="snapshot-pill">
            <span className="snapshot-dot" /> Pricing snapshot · 22 Dec 2026
          </div>
        </div>

        <nav className="view-switch" aria-label="Workspace views">
          <button
            type="button"
            className={view === "workspace" ? "active" : ""}
            onClick={() => setView("workspace")}
          >
            Workload form
          </button>
          <button
            type="button"
            className={view === "results" ? "active" : ""}
            onClick={() => setView("results")}
          >
            Results &amp; savings
          </button>
        </nav>

        {view === "workspace" && (
          <>
            <section className="metric-grid" aria-label="Cost summary">
              <article className="metric-card metric-primary">
                <div className="metric-label">
                  ESTIMATED MONTHLY SAVINGS{" "}
                  <span
                    className="info-mark"
                    title="Scenario estimate, not a measured billing result"
                  >
                    i
                  </span>
                </div>
                <div className="metric-value">{money(savings)}</div>
                <div className="metric-foot">
                  <span className="metric-positive">{percent(savingsRate)}</span>{" "}
                  potential reduction from baseline
                </div>
              </article>
              <article className="metric-card">
                <div className="metric-label">CURRENT MONTHLY SPEND</div>
                <div className="metric-value">{money(baseline)}</div>
                <div className="metric-foot">
                  At {currentModel.name} list pricing
                </div>
              </article>
              <article className="metric-card">
                <div className="metric-label">OPTIMISED MONTHLY SPEND</div>
                <div className="metric-value">{money(optimised)}</div>
                <div className="metric-foot">
                  After selected optimisation levers
                </div>
              </article>
              <article className="metric-card">
                <div className="metric-label">PROJECTED ANNUAL SAVINGS</div>
                <div className="metric-value">
                  {money(result?.annualSavings ?? 0)}
                </div>
                <div className="metric-foot">
                  12-month run-rate, not a guarantee
                </div>
              </article>
            </section>

            <section
              className="workload-manager"
              aria-label="Workload management"
            >
              <div className="workload-manager-copy">
                <strong>Workloads</strong>
                <span>
                  {lines.length} workload{lines.length === 1 ? "" : "s"} · combined
                  spend shown below
                </span>
              </div>
              <div className="workload-actions">
                <div className="workload-tabs">
                  {lines.map((item, index) => (
                    <button
                      className={`workload-tab${
                        item.id === selectedLineId ? " active" : ""
                      }`}
                      type="button"
                      key={item.id}
                      onClick={() => setSelectedLineId(item.id)}
                      aria-pressed={item.id === selectedLineId}
                    >
                      Workload {index + 1}
                    </button>
                  ))}
                </div>
                <div className="workload-buttons">
                  <button type="button" onClick={addWorkload}>
                    + Add
                  </button>
                  <button type="button" onClick={duplicateWorkload}>
                    Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={removeWorkload}
                    disabled={lines.length === 1}
                  >
                    Remove
                  </button>
                </div>
              </div>
            </section>

            <div className="workspace-grid">
              <section className="panel input-panel">
                <div className="panel-heading">
                  <div>
                    <div className="eyebrow">01 / INPUT</div>
                    <h2>Workload profile</h2>
                  </div>
                  <span className="step-badge">CONFIGURE</span>
                </div>
                <p className="panel-description">
                  Configure the selected workload. Headline spend and savings
                  aggregate all workloads.
                </p>

                <div className="field-group">
                  <label htmlFor="model">Current model</label>
                  <select
                    id="model"
                    value={line.modelId}
                    onChange={(event) => update("modelId", event.target.value)}
                  >
                    {MODELS.map((model) => (
                      <option key={model.id} value={model.id}>
                        {model.name} · {model.provider}
                      </option>
                    ))}
                  </select>
                  <div className="field-hint">
                    Tier {currentModel.tier} · {currentModel.apiModelId}
                  </div>
                </div>

                <div className="field-row">
                  <div className="field-group">
                    <label htmlFor="requests">Requests / month</label>
                    <input
                      id="requests"
                      type="number"
                      min="0"
                      step="1000"
                      value={line.requestsPerMonth}
                      onChange={(event) =>
                        update("requestsPerMonth", Number(event.target.value))
                      }
                    />
                  </div>
                  <div className="field-group">
                    <label htmlFor="task">Workload type</label>
                    <select
                      id="task"
                      value={line.task}
                      onChange={(event) =>
                        update("task", event.target.value as TaskType)
                      }
                    >
                      {Object.entries(taskLabels).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="field-row">
                  <div className="field-group">
                    <label htmlFor="input-tokens">
                      Avg. input tokens / request
                    </label>
                    <input
                      id="input-tokens"
                      type="number"
                      min="0"
                      value={line.inputTokens}
                      onChange={(event) =>
                        update("inputTokens", Number(event.target.value))
                      }
                    />
                  </div>
                  <div className="field-group">
                    <label htmlFor="output-tokens">
                      Avg. output tokens / request
                    </label>
                    <input
                      id="output-tokens"
                      type="number"
                      min="0"
                      value={line.outputTokens}
                      onChange={(event) =>
                        update("outputTokens", Number(event.target.value))
                      }
                    />
                  </div>
                </div>

                <div className="field-group">
                  <div className="label-line">
                    <label htmlFor="quality">Quality requirement</label>
                    <span className="range-value">
                      {qualityLabels[line.quality]}
                    </span>
                  </div>
                  <select
                    id="quality"
                    value={line.quality}
                    onChange={(event) =>
                      update(
                        "quality",
                        event.target.value as QualityRequirement
                      )
                    }
                  >
                    {Object.entries(qualityLabels).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field-group slider-group">
                  <div className="label-line">
                    <label htmlFor="prefix">Repeated input prefix</label>
                    <span className="range-value">
                      {percent(line.prefixShare)}
                    </span>
                  </div>
                  <input
                    id="prefix"
                    className="range-input"
                    type="range"
                    min="0"
                    max="100"
                    value={line.prefixShare * 100}
                    onChange={(event) =>
                      update("prefixShare", Number(event.target.value) / 100)
                    }
                  />
                  <div className="range-caption">
                    <span>No repeated context</span>
                    <span>All input repeated</span>
                  </div>
                </div>

                <div className="field-group slider-group">
                  <div className="label-line">
                    <label htmlFor="batch">Requests that can wait</label>
                    <span className="range-value">
                      {percent(line.batchableShare)}
                    </span>
                  </div>
                  <input
                    id="batch"
                    className="range-input"
                    type="range"
                    min="0"
                    max="100"
                    value={line.batchableShare * 100}
                    onChange={(event) =>
                      update(
                        "batchableShare",
                        Number(event.target.value) / 100
                      )
                    }
                  />
                  <div className="range-caption">
                    <span>Real-time only</span>
                    <span>Can wait up to 24h</span>
                  </div>
                </div>

                <button
                  className="advanced-toggle"
                  type="button"
                  onClick={() => setAdvancedOpen((open) => !open)}
                  aria-expanded={advancedOpen}
                >
                  <span className="toggle-plus">
                    {advancedOpen ? "−" : "+"}
                  </span>{" "}
                  Advanced assumptions{" "}
                  <span className="toggle-hint">
                    {advancedOpen
                      ? "Hide"
                      : "Selected workload · cache · routing · commitment"}
                  </span>
                </button>

                {advancedOpen && (
                  <div className="advanced-content">
                    <div className="field-group">
                      <label htmlFor="cache-mode">Cache strategy</label>
                      <select
                        id="cache-mode"
                        value={cacheMode}
                        onChange={(event) =>
                          update(
                            "cacheMode",
                            event.target.value as "implicit" | "explicit"
                          )
                        }
                      >
                        <option value="implicit">
                          Implicit / probabilistic caching
                        </option>
                        <option value="explicit">Explicit cache objects</option>
                      </select>
                      <div className="field-hint">
                        Choose explicit only when your provider and model support
                        managed cache objects.
                      </div>
                    </div>
                    {cacheMode === "implicit" ? (
                      <div className="assumption-box">
                        <label className="check-label">
                          <input
                            type="checkbox"
                            checked={useObservedCacheRate}
                            onChange={(event) =>
                              update(
                                "cacheHitRate",
                                event.target.checked ? 0.9 : undefined
                              )
                            }
                          />{" "}
                          I have an observed cache-hit rate
                        </label>
                        {useObservedCacheRate ? (
                          <div className="field-group compact-field">
                            <div className="label-line">
                              <label htmlFor="cache-hit">
                                Observed cache-hit rate
                              </label>
                              <span className="range-value">
                                {cacheHitRate}%
                              </span>
                            </div>
                            <input
                              id="cache-hit"
                              className="range-input"
                              type="range"
                              min="0"
                              max="100"
                              value={cacheHitRate}
                              onChange={(event) =>
                                update(
                                  "cacheHitRate",
                                  Number(event.target.value) / 100
                                )
                              }
                            />
                          </div>
                        ) : (
                          <p>
                            Uses a 90% scenario assumption. Replace it with
                            provider cache telemetry for a measured estimate.
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="field-row">
                        <div className="field-group">
                          <label htmlFor="cache-instances">
                            Cache objects / month
                          </label>
                          <input
                            id="cache-instances"
                            type="number"
                            min="0"
                            value={cacheInstances}
                            onChange={(event) =>
                              update("explicitCache", {
                                instancesPerMonth: Number(event.target.value),
                                retentionHours,
                              })
                            }
                          />
                        </div>
                        <div className="field-group">
                          <label htmlFor="retention">
                            Avg. retention (hours)
                          </label>
                          <input
                            id="retention"
                            type="number"
                            min="0"
                            value={retentionHours}
                            onChange={(event) =>
                              update("explicitCache", {
                                instancesPerMonth: cacheInstances,
                                retentionHours: Number(event.target.value),
                              })
                            }
                          />
                        </div>
                      </div>
                    )}
                    <div className="assumption-box">
                      <label className="check-label">
                        <input
                          type="checkbox"
                          checked={useRoutingOverride}
                          onChange={(event) =>
                            update(
                              "routableShare",
                              event.target.checked ? 0.4 : undefined
                            )
                          }
                        />{" "}
                        Override routable request share
                      </label>
                      {useRoutingOverride ? (
                        <div className="field-group compact-field">
                          <div className="label-line">
                            <label htmlFor="routing">
                              Requests safe to route to a smaller model
                            </label>
                            <span className="range-value">
                              {routingShare}%
                            </span>
                          </div>
                          <input
                            id="routing"
                            className="range-input"
                            type="range"
                            min="0"
                            max="100"
                            value={routingShare}
                            onChange={(event) =>
                              update(
                                "routableShare",
                                Number(event.target.value) / 100
                              )
                            }
                          />
                        </div>
                      ) : (
                        <p>
                          Uses a task-based scenario default. Validate with
                          evaluations before deployment.
                        </p>
                      )}
                    </div>
                    <div className="assumption-box">
                      <label className="check-label">
                        <input
                          type="checkbox"
                          checked={showCommitted}
                          onChange={(event) =>
                            update(
                              "committedDiscount",
                              event.target.checked ? 0 : undefined
                            )
                          }
                        />{" "}
                        Include a negotiated Meterline discount
                      </label>
                      {showCommitted ? (
                        <div className="field-group compact-field">
                          <div className="label-line">
                            <label htmlFor="commitment">
                              Contracted discount
                            </label>
                            <span className="range-value">
                              {committedDiscount}%
                            </span>
                          </div>
                          <input
                            id="commitment"
                            className="range-input"
                            type="range"
                            min="0"
                            max="50"
                            value={committedDiscount}
                            onChange={(event) =>
                              update(
                                "committedDiscount",
                                Number(event.target.value) / 100
                              )
                            }
                          />
                        </div>
                      ) : (
                        <p>
                          No committed-capacity discount is assumed unless you
                          enable it.
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </section>

              <section className="panel results-panel">
                <div className="panel-heading">
                  <div>
                    <div className="eyebrow">02 / ANALYSIS</div>
                    <h2>Optimisation overview</h2>
                  </div>
                  <span className="status-pill">
                    <span /> SCENARIO
                  </span>
                </div>
                <p className="panel-description">
                  A combined breakdown across all workloads. Model alternatives
                  and the recommendation below refer to the selected workload.
                </p>

                {calculation.error ? (
                  <div className="error-box">{calculation.error}</div>
                ) : (
                  result && (
                    <>
                      <div className="spend-comparison">
                        <div className="spend-head">
                          <span>Monthly spend comparison</span>
                          <span className="muted">USD</span>
                        </div>
                        <div className="spend-line">
                          <span>Current</span>
                          <div className="bar-track">
                            <div
                              className="bar-fill bar-current"
                              style={{
                                width: `${baseline > 0 ? 100 : 0}%`,
                              }}
                            />
                          </div>
                          <strong>{money(baseline)}</strong>
                        </div>
                        <div className="spend-line">
                          <span>Optimised</span>
                          <div className="bar-track">
                            <div
                              className="bar-fill bar-optimised"
                              style={{
                                width: `${
                                  baseline > 0
                                    ? Math.max(
                                        0,
                                        Math.min(
                                          100,
                                          (optimised / baseline) * 100
                                        )
                                      )
                                    : 0
                                }%`,
                              }}
                            />
                          </div>
                          <strong>{money(optimised)}</strong>
                        </div>
                        <div className="spend-foot">
                          <span>Potential monthly reduction</span>
                          <strong>{money(savings)}</strong>
                        </div>
                      </div>

                      <div className="section-divider">
                        <span>LEVER CONTRIBUTION</span>
                        <span>MONTHLY SAVINGS</span>
                      </div>
                      <div className="lever-list">
                        {(
                          [
                            [
                              "downgrade",
                              "Model selection",
                              "Choose a lower-cost model that meets the quality bar",
                              result.savings.downgrade,
                            ],
                            [
                              "routing",
                              "Intelligent routing",
                              "Send suitable requests to a smaller model",
                              result.savings.routing,
                            ],
                            [
                              "caching",
                              "Prompt caching",
                              "Reduce repeated-prefix input charges",
                              result.savings.caching,
                            ],
                            [
                              "batch",
                              "Batch processing",
                              "Use eligible asynchronous pricing",
                              result.savings.batch,
                            ],
                            [
                              "committed",
                              "Committed discount",
                              "Apply the negotiated Meterline discount",
                              result.savings.committed,
                            ],
                          ] as const
                        ).map(([key, title, description, amount], index) => (
                          <div className="lever-row" key={key}>
                            <div className="lever-index">0{index + 1}</div>
                            <div className="lever-copy">
                              <strong>{title}</strong>
                              <span>{description}</span>
                            </div>
                            <strong
                              className={
                                amount > 0.005
                                  ? "saving-amount"
                                  : "zero-amount"
                              }
                            >
                              {amount > 0.005 ? `−${money(amount)}` : "—"}
                            </strong>
                          </div>
                        ))}
                      </div>

                      <div className="recommendation-card">
                        <div className="recommendation-icon">↗</div>
                        <div>
                          <div className="recommendation-label">
                            {(activeResult?.recommendedModelId ??
                              line.modelId) === line.modelId
                              ? "CURRENT MODEL RETAINED"
                              : "RECOMMENDED MODEL"}
                          </div>
                          <strong>
                            {getModel(
                              activeResult?.recommendedModelId ?? line.modelId
                            ).name}
                          </strong>
                          <p>
                            {activeResult?.reason ??
                              "No recommendation available for this workload."}
                          </p>
                          <p className="field-hint">
                            Quality gate:{" "}
                            {evaluateModelQuality(
                              activeResult?.recommendedModelId ?? line.modelId,
                              line.task,
                              line.quality
                            ).status === "passed"
                              ? "benchmark passed"
                              : "not benchmark-verified"}{" "}
                            · tier labels remain provisional.
                          </p>
                        </div>
                      </div>

                      <div className="model-options">
                        <div className="options-heading">
                          <h3>Model alternatives</h3>
                          <span>TOP COST OPTIONS</span>
                        </div>
                        {(activeResult?.options ?? []).length === 0 && (
                          <p className="panel-description">
                            No alternatives have passed a task-specific benchmark
                            for this quality requirement yet. The current model
                            is retained; no unverified downgrade or routing is
                            recommended.
                          </p>
                        )}
                        {(activeResult?.options ?? []).map((option) => (
                          <div className="model-option" key={option.modelId}>
                            <div className="model-option-main">
                              <span className={`tier-chip tier-${option.tier}`}>
                                T{option.tier}
                              </span>
                              <div>
                                <strong>{option.name}</strong>
                                <span>
                                  {option.provider} · {option.tradeoff} ·
                                  Verified score {option.qualityScore}/100
                                  (threshold {option.qualityThreshold})
                                </span>
                              </div>
                              {option.isCurrent && (
                                <span className="current-chip">CURRENT</span>
                              )}
                            </div>
                            <div className="model-option-cost">
                              <strong>
                                {money(option.optimisedMonthlyCost)}
                              </strong>
                              <span>/ month</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )
                )}
              </section>
            </div>

            {result &&
              result.lines.some((item) => item.warnings.length > 0) && (
                <section className="panel warnings-panel">
                  <div className="warnings-heading">
                    <div>
                      <div className="eyebrow">03 / ASSUMPTIONS</div>
                      <h2>What to validate</h2>
                    </div>
                    <span className="warning-count">
                      {result.lines.reduce(
                        (count, item) => count + item.warnings.length,
                        0
                      )}{" "}
                      NOTES
                    </span>
                  </div>
                  <p className="panel-description">
                    These notes affect how confidently you can interpret the
                    savings estimate. They are not necessarily errors.
                  </p>
                  <div className="warning-list">
                    {result.lines.flatMap((item, lineIndex) =>
                      item.warnings.map((warning, index) => (
                        <div
                          className="warning-item"
                          key={`${item.lineId}-${index}-${warning}`}
                        >
                          <span className="warning-icon">!</span>
                          <span>
                            <strong>Workload {lineIndex + 1}:</strong> {warning}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              )}
          </>
        )}

        {view === "results" && (
          <section className="results-page">
            <div className="results-page-heading">
              <div>
                <div className="eyebrow">03 / RESULTS</div>
                <h2>Savings breakdown</h2>
                <p className="subtitle">
                  A transparent view of estimated spend and each optimisation
                  lever across your workloads.
                </p>
              </div>
              <span className="status-pill">
                <span /> SCENARIO ESTIMATE
              </span>
            </div>
            {result && (
              <>
                <div className="results-summary-grid">
                  <article className="metric-card">
                    <div className="metric-label">CURRENT MONTHLY SPEND</div>
                    <div className="metric-value">
                      {money(result.stages.baseline)}
                    </div>
                  </article>
                  <article className="metric-card">
                    <div className="metric-label">OPTIMISED MONTHLY SPEND</div>
                    <div className="metric-value">
                      {money(result.stages.afterCommitted)}
                    </div>
                  </article>
                  <article className="metric-card metric-primary">
                    <div className="metric-label">POTENTIAL MONTHLY SAVINGS</div>
                    <div className="metric-value">
                      {money(result.monthlySavings)}
                    </div>
                  </article>
                  <article className="metric-card">
                    <div className="metric-label">PROJECTED ANNUAL SAVINGS</div>
                    <div className="metric-value">
                      {money(result.annualSavings)}
                    </div>
                  </article>
                </div>
                <section className="panel chart-panel">
                  <div className="panel-heading">
                    <div>
                      <div className="eyebrow">COST COMPARISON</div>
                      <h2>Before vs. after optimisation</h2>
                    </div>
                    <span className="muted">USD / month</span>
                  </div>
                  <div className="comparison-chart">
                    <div className="chart-row">
                      <span>Current spend</span>
                      <div className="chart-track">
                        <div
                          className="chart-bar chart-baseline"
                          style={{
                            width: `${
                              result.stages.baseline > 0 ? 100 : 0
                            }%`,
                          }}
                        />
                      </div>
                      <strong>{money(result.stages.baseline)}</strong>
                    </div>
                    <div className="chart-row">
                      <span>Optimised spend</span>
                      <div className="chart-track">
                        <div
                          className="chart-bar chart-optimised"
                          style={{
                            width: `${
                              result.stages.baseline > 0
                                ? Math.max(
                                    0,
                                    Math.min(
                                      100,
                                      (result.stages.afterCommitted /
                                        result.stages.baseline) *
                                        100
                                    )
                                  )
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                      <strong>{money(result.stages.afterCommitted)}</strong>
                    </div>
                  </div>
                  <div className="chart-legend">
                    <span>
                      <i className="legend-baseline" /> Current
                    </span>
                    <span>
                      <i className="legend-optimised" /> Optimised
                    </span>
                  </div>
                </section>
                <section className="panel chart-panel">
                  <div className="panel-heading">
                    <div>
                      <div className="eyebrow">SAVINGS CONTRIBUTION</div>
                      <h2>Where savings come from</h2>
                    </div>
                    <span className="muted">Monthly</span>
                  </div>
                  <div className="lever-chart-list">
                    {(
                      [
                        ["Model selection", result.savings.downgrade],
                        ["Intelligent routing", result.savings.routing],
                        ["Prompt caching", result.savings.caching],
                        ["Batch processing", result.savings.batch],
                        ["Committed discount", result.savings.committed],
                      ] as const
                    ).map(([label, amount]) => (
                      <div className="lever-chart-row" key={label}>
                        <div className="lever-chart-meta">
                          <span>{label}</span>
                          <strong>{money(amount)}</strong>
                        </div>
                        <div className="chart-track">
                          <div
                            className="chart-bar chart-optimised"
                            style={{
                              width: `${
                                result.monthlySavings > 0
                                  ? Math.max(
                                      0,
                                      Math.min(
                                        100,
                                        (amount / result.monthlySavings) * 100
                                      )
                                    )
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="chart-note">
                    Contributions are applied in sequence by the cost engine and
                    sum to the estimated monthly savings. Zero-value levers are
                    shown for transparency.
                  </p>
                </section>
                <section className="panel workload-results-panel">
                  <div className="panel-heading">
                    <div>
                      <div className="eyebrow">WORKLOAD DETAIL</div>
                      <h2>Per-workload results</h2>
                    </div>
                    <span className="muted">{result.lines.length} workloads</span>
                  </div>
                  {result.lines.map((item, index) => (
                    <article className="workload-result-row" key={item.lineId}>
                      <div>
                        <strong>Workload {index + 1}</strong>
                        <span>
                          {getModel(item.currentModelId).name} ·{" "}
                          {taskLabels[
                            lines.find((entry) => entry.id === item.lineId)
                              ?.task ?? "chat"
                          ]}
                        </span>
                      </div>
                      <div>
                        <strong>{money(item.stages.baseline)}</strong>
                        <span>Current / month</span>
                      </div>
                      <div>
                        <strong>{money(item.stages.afterCommitted)}</strong>
                        <span>Optimised / month</span>
                      </div>
                      <div>
                        <strong className="saving-amount">
                          {money(item.totalSavings)}
                        </strong>
                        <span>Potential savings</span>
                      </div>
                    </article>
                  ))}
                  {reportId && (
                    <LeadCaptureForm
                      reportId={reportId}
                      monthlySavings={result.monthlySavings}
                      lines={lines}
                    />
                  )}
                </section>
              </>
            )}
          </section>
        )}

        <footer className="footer-note">
          <span>meterline / COST INTELLIGENCE</span>
          <span>
            Estimates use published list pricing and user-provided workload
            assumptions. Not a provider invoice or guaranteed saving.
          </span>
        </footer>
      </section>
    </main>
  );
}