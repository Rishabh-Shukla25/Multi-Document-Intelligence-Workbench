import type { Source } from "../../types";

export default function SourceBadge({ source }: { source: Source }) {
  const unverified = source.verified === false;
  return (
    <details className={unverified ? "source source-unverified" : "source"}>
      <summary
        title={
          source.verified === undefined
            ? undefined
            : unverified
              ? "This quote was not found verbatim in the source document"
              : "Quote verified against the source document"
        }
      >
        {source.fileName}
        {source.page ? `, page ${source.page}` : ""}
        {unverified ? " · unverified quote" : ""}
      </summary>
      <blockquote>{source.quote}</blockquote>
    </details>
  );
}
