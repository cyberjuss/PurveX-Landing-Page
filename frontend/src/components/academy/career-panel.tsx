"use client";

import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Gauge } from "lucide-react";
import type { RoleId } from "@/lib/academy-certs";
import type { Track } from "@/lib/academy-proof";
import { CareerCheck } from "@/components/academy/career-check";
import { SidePanel } from "@/components/academy/side-panel";

// The resume check opens in the editor's side panel from a floating button
// that stays one click away while scrolling. The panel stays mounted once
// opened, so closing it to edit a bullet keeps the grade and the job list.

type Props = {
  role: RoleId | null;
  /** The target roles from Goals, which the grade measures against. */
  goalRoles: RoleId[];
  /** The one track the portfolio renders as, so the resume matches it. */
  portfolioTrack: Track;
  hasResume: boolean;
  /** Saves a PDF as the portfolio resume, the same as Your details does. */
  onSaveResume?: (file: File) => Promise<boolean>;
};

const noop = () => () => {};
const onClient = () => true;
const onServer = () => false;

export function CareerPanel({ role, goalRoles, portfolioTrack, hasResume, onSaveResume }: Props) {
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
      {/* On <body>, so no transformed ancestor in the editor can pull it off the corner. */}
      {ready &&
        createPortal(
          <button ref={fabRef} type="button" className={`cc-fab${open ? " is-hidden" : ""}`} onClick={() => setOpen(true)} aria-label="Open resume grade and job scan" title="Resume grade and job scan">
            <Gauge className="h-5 w-5" aria-hidden />
            <span className="cc-fab__label">Resume check</span>
          </button>,
          document.body,
        )}

      <SidePanel open={open} title="Resume check" wide onClose={close}>
        <CareerCheck role={role} goalRoles={goalRoles} portfolioTrack={portfolioTrack} hasResume={hasResume} onSaveResume={onSaveResume} />
      </SidePanel>
    </>
  );
}
