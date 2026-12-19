import { Fragment } from "react";

/** Renders line breaks and paints the CMS "gold highlight" phrase. Plain text only, so nothing needs sanitising. */
export function HeadingText({ text, highlight, className = "gold-text" }: { text: string; highlight?: string; className?: string }) {
  return text.split("\n").map((line, i) => {
    const at = highlight ? line.indexOf(highlight) : -1;
    return (
      <Fragment key={i}>
        {i > 0 && <br />}
        {at < 0 ? line : (
          <>
            {line.slice(0, at)}
            <span className={className}>{highlight}</span>
            {line.slice(at + highlight!.length)}
          </>
        )}
      </Fragment>
    );
  });
}
