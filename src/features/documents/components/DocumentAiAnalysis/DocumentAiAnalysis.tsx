import type {
  DocumentAiAnalysis as DocumentAiAnalysisResult,
  DocumentAiConfidence,
} from "../../types/document-ai.types";

export const DOCUMENT_AI_STRINGS = {
  title: "AI Document Analysis",
  advisory: "AI-generated analysis",
  analyzing: "Analyzing document...",
  summary: "Summary",
  keyPoints: "Key Points",
  actionItems: "Action Items",
  importantDates: "Important Dates",
  risks: "Risks / Warnings",
  confidence: "Confidence",
  limitations: "Limitations",
  noOwner: "No owner mentioned",
  noDueDate: "No due date mentioned",
  meta: "AI run",
} as const;

const CONFIDENCE_LABEL: Record<DocumentAiConfidence, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
};

const CONFIDENCE_CLASS: Record<DocumentAiConfidence, string> = {
  HIGH: "border-positive/25 bg-positive/10 text-positive",
  MEDIUM: "border-caution/25 bg-caution/10 text-caution",
  LOW: "border-critical/25 bg-critical/10 text-critical",
};

export interface DocumentAiAnalysisProps {
  documentName: string;
  analysis: DocumentAiAnalysisResult | null;
  pending: boolean;
  error: string | null;
}

export const DocumentAiAnalysis = ({
  documentName,
  analysis,
  pending,
  error,
}: DocumentAiAnalysisProps) => (
  <section
    className="grid min-w-0 gap-2.5 rounded-[12px] border border-dashed border-line bg-subtle p-3"
    aria-label={`${DOCUMENT_AI_STRINGS.title} for ${documentName}`}
  >
    <header className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0">
        <h4 className="m-0 text-[12.5px] font-bold text-ink">{DOCUMENT_AI_STRINGS.title}</h4>
        <p className="mt-0.5 mb-0 text-[11px] leading-snug break-words text-ink-secondary">
          {documentName}
        </p>
      </div>
      <span className="rounded-full border border-caution/25 bg-caution/10 px-2 py-0.5 text-[9.5px] font-semibold tracking-[0.04em] text-caution uppercase">
        {DOCUMENT_AI_STRINGS.advisory}
      </span>
    </header>

    {pending && (
      <p className="m-0 text-[11.5px] font-semibold text-ink-secondary" role="status">
        {DOCUMENT_AI_STRINGS.analyzing}
      </p>
    )}

    {error && (
      <p
        className="m-0 rounded-[9px] border border-critical/25 bg-critical/10 px-2.5 py-2 text-[11px] leading-snug font-medium text-critical"
        role="alert"
      >
        {error}
      </p>
    )}

    {analysis && !pending && (
      <div className="grid gap-3 border-t border-line pt-3" aria-live="polite">
        <AnalysisSection title={DOCUMENT_AI_STRINGS.summary}>
          <p className="m-0 text-[11.5px] leading-relaxed text-ink">{analysis.summary}</p>
        </AnalysisSection>

        {analysis.keyPoints.length > 0 && (
          <AnalysisSection title={DOCUMENT_AI_STRINGS.keyPoints}>
            <TextList items={analysis.keyPoints} />
          </AnalysisSection>
        )}

        {analysis.actionItems.length > 0 && (
          <AnalysisSection title={DOCUMENT_AI_STRINGS.actionItems}>
            <ul className="m-0 grid list-none gap-1.5 p-0">
              {analysis.actionItems.map((item, index) => (
                <li
                  className="grid gap-1 rounded-[9px] border border-line bg-elevated p-2.5"
                  key={`${item.action}-${index}`}
                >
                  <strong className="text-[11.5px] font-semibold text-ink">{item.action}</strong>
                  <span className="text-[10.5px] leading-snug text-ink-secondary">
                    {item.ownerMentioned ?? DOCUMENT_AI_STRINGS.noOwner} ·{" "}
                    {item.dueDateMentioned ?? DOCUMENT_AI_STRINGS.noDueDate}
                  </span>
                </li>
              ))}
            </ul>
          </AnalysisSection>
        )}

        {analysis.importantDates.length > 0 && (
          <AnalysisSection title={DOCUMENT_AI_STRINGS.importantDates}>
            <ul className="m-0 grid list-none gap-1.5 p-0">
              {analysis.importantDates.map((item, index) => (
                <li
                  className="grid gap-1 rounded-[9px] border border-line bg-elevated p-2.5"
                  key={`${item.dateText}-${index}`}
                >
                  <strong className="text-[11.5px] font-semibold text-ink">{item.dateText}</strong>
                  <span className="text-[10.5px] leading-snug text-ink-secondary">
                    {item.context}
                  </span>
                </li>
              ))}
            </ul>
          </AnalysisSection>
        )}

        {analysis.risksOrWarnings.length > 0 && (
          <AnalysisSection title={DOCUMENT_AI_STRINGS.risks}>
            <TextList items={analysis.risksOrWarnings} />
          </AnalysisSection>
        )}

        <AnalysisSection title={DOCUMENT_AI_STRINGS.confidence}>
          <span
            className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${CONFIDENCE_CLASS[analysis.confidence]}`}
            data-confidence={analysis.confidence}
          >
            {CONFIDENCE_LABEL[analysis.confidence]}
          </span>
        </AnalysisSection>

        {analysis.limitations.length > 0 && (
          <AnalysisSection title={DOCUMENT_AI_STRINGS.limitations}>
            <TextList items={analysis.limitations} />
          </AnalysisSection>
        )}

        <p className="m-0 text-[10px] leading-snug break-words text-ink-muted">
          {DOCUMENT_AI_STRINGS.meta}: {analysis.meta.provider} · {analysis.meta.model} ·{" "}
          {analysis.meta.latencyMs} ms · {analysis.meta.attempts}{" "}
          {analysis.meta.attempts === 1 ? "attempt" : "attempts"}
        </p>
      </div>
    )}
  </section>
);

const AnalysisSection = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section>
    <h5 className="m-0 mb-1 text-[10px] font-semibold tracking-[0.06em] text-ink-muted uppercase">
      {title}
    </h5>
    {children}
  </section>
);

const TextList = ({ items }: { items: string[] }) => (
  <ul className="m-0 grid list-disc gap-1.5 pl-4 text-[11.5px] leading-relaxed text-ink">
    {items.map((item, index) => (
      <li key={`${item}-${index}`}>{item}</li>
    ))}
  </ul>
);
