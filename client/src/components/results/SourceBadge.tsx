import type { Source } from "../../types";

export default function SourceBadge({ source }: { source: Source }) {
  return (
    <details className="source">
      <summary>
        {source.fileName}
        {source.page ? `, page ${source.page}` : ""}
      </summary>
      <blockquote>{source.quote}</blockquote>
    </details>
  );
}
