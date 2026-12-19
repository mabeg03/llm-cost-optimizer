"use client";

import { useState } from "react";

export default function CopyLink() {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button type="button" className="btn" onClick={copy}>
      {copied ? "Link copied" : "Copy this report link"}
    </button>
  );
}
