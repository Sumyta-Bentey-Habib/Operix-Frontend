import type { JsonValue } from "../../types/activity.types";

const renderValue = (value: JsonValue): string => {
  if (value === null) return "null";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return JSON.stringify(value);
};

export const ActivityMetadata = ({ metadata }: { metadata: JsonValue | null }) => {
  if (metadata === null) {
    return <p className="m-0 text-[10.5px] leading-snug text-ink-muted italic">No metadata.</p>;
  }

  if (typeof metadata !== "object" || Array.isArray(metadata)) {
    return (
      <p className="m-0 min-w-0 font-mono text-[10.5px] leading-snug break-words text-ink-secondary [overflow-wrap:anywhere]">
        {renderValue(metadata)}
      </p>
    );
  }

  const entries = Object.entries(metadata);

  if (entries.length === 0) {
    return <p className="m-0 text-[10.5px] leading-snug text-ink-muted italic">No metadata.</p>;
  }

  return (
    <dl className="m-0 flex min-w-0 flex-wrap items-center gap-1.5">
      {entries.map(([key, value]) => (
        <div
          className="inline-flex min-w-0 max-w-full items-baseline gap-1.5 rounded-[8px] border border-line bg-subtle px-2 py-1"
          key={key}
        >
          <dt className="shrink-0 text-[10px] leading-snug font-semibold text-ink-muted">{key}</dt>
          <dd className="m-0 min-w-0 font-mono text-[10.5px] leading-snug break-words text-ink-secondary [overflow-wrap:anywhere]">
            {renderValue(value)}
          </dd>
        </div>
      ))}
    </dl>
  );
};
