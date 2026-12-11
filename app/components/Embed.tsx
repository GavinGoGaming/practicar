import type { EmbedSpec } from "./Types";

function describe(embed: EmbedSpec): { src: string; title: string; sandbox?: string } | null {
  switch (embed.type) {
    case "desmos-graphing":
      return { src: "https://www.desmos.com/calculator", title: "Desmos graphing calculator" };
    case "desmos-scientific":
      return { src: "https://www.desmos.com/scientific", title: "Desmos scientific calculator" };
    case "url":
      return {
        src: embed.url,
        title: embed.title ?? "Embedded page",
        sandbox: "allow-scripts allow-same-origin allow-forms allow-popups",
      };
    default:
      return null;
  }
}

/** The "desmos" class is kept so your existing .desmos CSS (and mobile hiding) still applies. */
export default function Embed({ embed }: { embed: EmbedSpec }) {
  const info = describe(embed);
  if (!info) return null;
  return (
    <iframe
      className="embed desmos"
      src={info.src}
      title={info.title}
      sandbox={info.sandbox}
    />
  );
}