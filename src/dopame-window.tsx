"use client";

import { useEffect, useId, useState, type SubmitEvent } from "react";
import DopameKitchenTools from "./dopame-kitchen-tools";

type OpenApp = (app: string, request: { kind: string }, options: { newWindow: boolean }) => Promise<unknown>;

function loadOpenModule() {
  const moduleName = "acde:open";
  return import(/* webpackIgnore: true */ moduleName);
}
function appLinkPath(raw: string, origin: string): string | null {
  if (!raw.trim()) return null;
  try {
    const url = new URL(raw.trim(), origin);
    const localOrigin = url.origin === origin || (url.hostname === "acde.local" && url.protocol === "http:" && !url.port);
    const supportedPath = /^\/share\/[A-Za-z0-9_-]{1,256}\/?$/.test(url.pathname)
      || /^\/recipes\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/?$/i.test(url.pathname);
    return localOrigin && supportedPath && !url.username && !url.password && !url.search && !url.hash ? url.pathname : null;
  } catch {
    return null;
  }
}


export default function DopameWindow({ locale }: { locale: string }) {
  const [openApp, setOpenApp] = useState<OpenApp | null>(null);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [link, setLink] = useState("");
  const [linkFailed, setLinkFailed] = useState(false);
  const linkId = useId();
  const chinese = locale.startsWith("zh");

  useEffect(() => {
    let active = true;
    loadOpenModule().then((module) => {
      if (active && typeof module.open === "function") setOpenApp(() => module.open);
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  if (!openApp) return null;

  async function openWindow() {
    if (!openApp || pending) return;
    setPending(true);
    setFailed(false);
    try {
      await openApp("norish", { kind: "new-window" }, { newWindow: true });
    } catch {
      setFailed(true);
    }
    setPending(false);
  }

  function openLink(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setLinkFailed(false);
    const path = appLinkPath(link, globalThis.location.origin);
    if (!path) {
      setLinkFailed(true);
      return;
    }
    globalThis.location.assign(path);
  }

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-2">
      <DopameKitchenTools locale={locale} />
      {linkOpen && <form id={`${linkId}-panel`} onSubmit={openLink}
        className="bg-surface text-foreground flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2 rounded-lg border p-3 shadow-sm">
        <label htmlFor={linkId}>{chinese ? "菜谱或分享链接" : "Recipe or share link"}</label>
        <p id={`${linkId}-hint`} className="text-sm">
          {chinese ? "打开此应用生成的 acde.local 链接或 /share/… 路径。" : "Open an acde.local link or /share/… path created by this app."}
        </p>
        <input id={linkId} type="text" value={link} required autoComplete="off" spellCheck={false}
          aria-describedby={`${linkId}-hint${linkFailed ? ` ${linkId}-error` : ""}`}
          aria-invalid={linkFailed || undefined}
          className="bg-field rounded border p-2 text-base" placeholder="/share/…"
          onChange={event => { setLink(event.target.value); setLinkFailed(false); }} />
        {linkFailed && <p id={`${linkId}-error`} role="alert" className="text-sm">
          {chinese ? "请输入此应用的菜谱或分享链接。" : "Enter a recipe or share link from this app."}
        </p>}
        <button type="submit" className="rounded border px-3 py-2">{chinese ? "打开链接" : "Open link"}</button>
      </form>}
      {failed && <p role="alert" className="bg-surface rounded-lg p-3 text-sm">
        {chinese ? "无法打开新窗口，请重试。" : "Unable to open another window. Please try again."}
      </p>}
      <button type="button" aria-expanded={linkOpen} aria-controls={`${linkId}-panel`}
        className="bg-surface text-foreground rounded-lg border px-3 py-2 text-sm shadow-sm"
        onClick={() => setLinkOpen(value => !value)}>
        {linkOpen ? (chinese ? "收起链接入口" : "Hide link entry") : (chinese ? "打开应用链接" : "Open app link")}
      </button>
      <button type="button" disabled={pending} onClick={openWindow}
        className="bg-surface text-foreground rounded-lg border px-3 py-2 text-sm shadow-sm">
        {pending ? (chinese ? "正在打开…" : "Opening…") : (chinese ? "打开另一个窗口" : "Open another window")}
      </button>
    </div>
  );
}
