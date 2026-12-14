"use client";

import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Gauge } from "lucide-react";
import type { RoleId } from "@/lib/academy-certs";
import { CareerCheck } from "@/components/academy/career-check";
import { PanelCard, SidePanel } from "@/components/academy/side-panel";

// The resume check opens in the editor's side panel, from a card in the page
// and from a floating button that stays one click away while scrolling. The
// panel stays mounted once opened, so closing it to edit a bullet keeps the
// grade and the job list.

type Props = {
  role: RoleId | null;
  hasResume: boolean;
  /** Saves a PDF as the portfolio resume, the same as Your details does. */
  onSaveResume?: (file: File) => Promise<boolean>;
};

const noop = () => () => {};
const onClient = () => true;
const onServer = () => false;

export function CareerPanel({ role, hasResume, onSaveResume }: Props) {
  const [open, setOpen] = useState(false);
  const fabRef = useRef<HTMLButtonElement>(null);
  // document.body exists only in the browser.
  const ready = useSyncExternalStore(noop, onClient, onServer);
  const close = useCallback(() => {
    setOpen(false);
    fabRef.current?.focus();
  }, []);

  return (
    <>
      <PanelCard icon={Gauge} title="Resume check and job match" sub="Upload your resume, get a grade and fixes, then find fresh roles that fit" onOpen={() => setOpen(true)} />

      {/* On <body>, so no transformed ancestor in the editor can pull it off the corner. */}
      {ready &&
        createPortal(
          <button ref={fabRef} type="button" className={`cc-fab${open ? " is-hidden" : ""}`} onClick={() => setOpen(true)} aria-label="Open resume check and job match" title="Resume check and job match">
            <Gauge className="h-5 w-5" aria-hidden />
            <span className="cc-fab__label">Resume check</span>
          </button>,
          document.body,
        )}

      <SidePanel open={open} title="Resume check" wide onClose={close}>
        <p>Grade your resume the way recruiters screen it, fix what matters most, then find open roles that fit.</p>
        <CareerCheck role={role} hasResume={hasResume} onSaveResume={onSaveResume} />
      </SidePanel>
    </>
  );
}
