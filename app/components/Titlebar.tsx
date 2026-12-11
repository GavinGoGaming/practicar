import Link from "next/link";

export default function Titlebar() {
  return (
    <div className="titlebar">
      <Link href="/">
        <span>practicar</span>
      </Link>
    </div>
  );
}