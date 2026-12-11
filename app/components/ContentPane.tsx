import type { ContentSpec } from "./Types";
import Whiteboard from "./Whiteboard";

export default function ContentPane({ content }: { content: ContentSpec }) {
  if (content.type === "code") {
    // Placeholder: the code compiler isn't built yet.
    return (
      <div className="code-pane">
        <i className="fa-solid fa-terminal" aria-hidden="true" />
        <span>Code compiler coming soon</span>
      </div>
    );
  }
  return <Whiteboard image={content.image} />;
}