"use client";

/* eslint-disable @next/next/no-img-element -- admin previews of freshly uploaded photos; no need for the optimiser here */

import { useRef, useState, useTransition, type DragEvent, type ReactNode } from "react";
import { MAX_INPUT_BYTES, resizeImage } from "@/lib/admin/resize";
import type { ActionResult } from "@/lib/auth";
import type { PhotoKind, PropertyStatus } from "@/lib/db/types";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { PHOTO_BUCKET } from "@/lib/supabase/config";
import {
  addPhotos,
  createRoom,
  deletePhoto,
  deleteRoom,
  movePhoto,
  movePick,
  moveRoom,
  prepareUploads,
  renameRoom,
  setCover,
  togglePick,
  updatePhotoText,
  type PickList,
} from "../../../../_actions/photos";

export type PMProperty = {
  id: string;
  slug: string;
  status: PropertyStatus;
  conceptGallery: boolean;
  coverPhotoId: string | null;
  mosaic: string[];
  compare: string[];
  factSheet: string[];
};
export type PMRoom = { id: string; slug: string; label: string; coverPhotoId: string | null };
export type PMPhoto = { id: string; roomId: string; kind: PhotoKind; url: string; alt: string; caption: string };

const PICKS: { list: PickList; key: "mosaic" | "compare" | "factSheet"; title: string; max: number; help: string; tag: string }[] = [
  { list: "mosaic", key: "mosaic", title: "Top of the listing", max: 5, help: "Five photos above the title. The first one is the large photo.", tag: "Top" },
  { list: "compare", key: "compare", title: "Today & Tomorrow", max: 6, help: "Homepage pairs: the room's real photo beside this one. One per room.", tag: "T&T" },
  { list: "fact_sheet", key: "factSheet", title: "Fact sheet strip", max: 4, help: "Four small photos along the bottom of the printable fact sheet.", tag: "Sheet" },
];

export function PhotoManager({ property, rooms, photos }: { property: PMProperty; rooms: PMRoom[]; photos: PMPhoto[] }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [progress, setProgress] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [newRoom, setNewRoom] = useState("");
  const byId = new Map(photos.map((p) => [p.id, p]));
  const roomById = new Map(rooms.map((r) => [r.id, r]));

  /** Runs a server action; shows its error, if any. The page refreshes itself on success. */
  const run = (fn: () => Promise<ActionResult | ActionResult<unknown>>) => {
    setError("");
    startTransition(async () => {
      const r = await fn();
      if (!r.ok) setError(r.error);
    });
  };

  const upload = (roomId: string, kind: PhotoKind, fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
    const skipped = Array.from(fileList).length - files.length;
    const tooBig = files.filter((f) => f.size > MAX_INPUT_BYTES);
    const ok = files.filter((f) => f.size <= MAX_INPUT_BYTES).slice(0, kind === "as-is" ? 1 : 40);
    if (!ok.length) {
      setError(skipped || tooBig.length ? "Choose JPG, PNG or WebP photos under 40 MB." : "");
      return;
    }
    setError("");
    startTransition(async () => {
      setProgress(`Preparing ${ok.length} photo${ok.length > 1 ? "s" : ""}…`);
      const tickets = await prepareUploads(roomId, kind, ok.length);
      if (!tickets.ok || !tickets.data) {
        setProgress("");
        setError(tickets.ok ? "Upload couldn't start." : tickets.error);
        return;
      }
      const storage = createSupabaseBrowserClient().storage.from(PHOTO_BUCKET);
      const done: { path: string; width: number; height: number }[] = [];
      let failed = 0;
      for (let i = 0; i < tickets.data.length; i++) {
        setProgress(`Uploading ${i + 1} of ${tickets.data.length}…`);
        try {
          const { blob, width, height } = await resizeImage(ok[i]);
          const t = tickets.data[i];
          const { error: upError } = await storage.uploadToSignedUrl(t.path, t.token, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
          if (upError) throw upError;
          done.push({ path: t.path, width, height });
        } catch (err) {
          console.error(err);
          failed++;
        }
      }
      setProgress(done.length ? "Saving…" : "");
      if (done.length) {
        const r = await addPhotos(roomId, kind, done);
        if (!r.ok) setError(r.error);
      }
      setProgress("");
      const notes = [
        failed && `${failed} photo${failed > 1 ? "s" : ""} couldn't be uploaded (try a JPG, or check your connection).`,
        tooBig.length && `${tooBig.length} file${tooBig.length > 1 ? "s were" : " was"} over 40 MB.`,
        skipped && `${skipped} file${skipped > 1 ? "s weren't photos" : " wasn't a photo"}.`,
      ].filter(Boolean);
      if (notes.length) setError(notes.join(" "));
    });
  };

  const tagsFor = (ph: PMPhoto, room: PMRoom) => {
    const tags: { label: string; gold?: boolean }[] = [];
    if (property.coverPhotoId === ph.id) tags.push({ label: "Card photo", gold: true });
    if ((room.coverPhotoId ?? firstGallery(room.id)?.id) === ph.id) tags.push({ label: "Room cover" });
    for (const p of PICKS) {
      const i = property[p.key].indexOf(ph.id);
      if (i >= 0) tags.push({ label: p.list === "compare" ? p.tag : `${p.tag} ${i + 1}` });
    }
    return tags;
  };
  const firstGallery = (roomId: string) => photos.find((p) => p.roomId === roomId && p.kind === "gallery");
  const galleryCount = photos.filter((p) => p.kind === "gallery").length;

  return (
    <div aria-busy={pending}>
      <div className="a-card" style={{ position: "sticky", top: 0, zIndex: 25, padding: "12px 18px", display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <span className="a-muted" style={{ fontSize: ".88rem" }}>
          {rooms.length} room{rooms.length === 1 ? "" : "s"} · {galleryCount} photo{galleryCount === 1 ? "" : "s"}. Changes go live straight away.
        </span>
        <span style={{ marginLeft: "auto", fontSize: ".85rem" }} role="status">
          {progress || (pending ? "Saving…" : "")}
        </span>
        {(property.status === "for-sale" || property.status === "sold") && (
          <a className="a-btn a-btn--ghost a-btn--sm" href={`/properties/${property.slug}#gallery`} target="_blank" rel="noopener">
            View gallery ↗
          </a>
        )}
      </div>
      {error && (
        <p className="a-flash a-flash--error" role="alert">
          {error}
        </p>
      )}

      <section className="a-card">
        <h2>Featured photos</h2>
        <p className="a-hint">Choose these from each photo&apos;s ⋯ menu below. Empty lists are filled automatically from the room covers.</p>
        <div className="pm-picks">
          {PICKS.map((p) => {
            const ids = property[p.key].filter((id) => byId.has(id));
            return (
              <div key={p.list}>
                <b>
                  {p.title} <span className="a-muted">({ids.length}/{p.max})</span>
                </b>
                <div className="a-muted" style={{ fontSize: ".78rem" }}>
                  {p.help}
                </div>
                {ids.length ? (
                  <ol>
                    {ids.map((id, i) => {
                      const ph = byId.get(id)!;
                      return (
                        <li key={id} style={{ marginBottom: 6 }}>
                          <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
                            <img src={ph.url} alt="" width={44} height={33} style={{ objectFit: "cover", borderRadius: 3 }} />
                            {roomById.get(ph.roomId)?.label}
                            <button type="button" className="a-btn a-btn--ghost a-btn--sm" disabled={pending || i === 0} aria-label="Move earlier" onClick={() => run(() => movePick(p.list, property.id, id, -1))}>
                              ↑
                            </button>
                            <button
                              type="button"
                              className="a-btn a-btn--ghost a-btn--sm"
                              disabled={pending || i === ids.length - 1}
                              aria-label="Move later"
                              onClick={() => run(() => movePick(p.list, property.id, id, 1))}
                            >
                              ↓
                            </button>
                            <button type="button" className="a-btn a-btn--ghost a-btn--sm" disabled={pending} aria-label="Remove" onClick={() => run(() => togglePick(p.list, id))}>
                              ✕
                            </button>
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                ) : (
                  <p className="a-muted" style={{ fontSize: ".82rem", marginTop: 6 }}>
                    Automatic.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {rooms.map((room, ri) => {
        const gallery = photos.filter((p) => p.roomId === room.id && p.kind === "gallery");
        const asIs = photos.find((p) => p.roomId === room.id && p.kind === "as-is");
        return (
          <section className="a-card pm-room" key={room.id} id={`room-${room.slug}`}>
            <div className="pm-room__head">
              <div className="pm-room__title">
                <h3>{room.label}</h3>
                <span className="a-muted" style={{ fontSize: ".82rem" }}>
                  {gallery.length} photo{gallery.length === 1 ? "" : "s"}
                </span>
              </div>
              <div className="a-actions">
                <button type="button" className="a-btn a-btn--ghost a-btn--sm" disabled={pending || ri === 0} onClick={() => run(() => moveRoom(room.id, -1))} aria-label={`Move ${room.label} up`}>
                  ↑
                </button>
                <button
                  type="button"
                  className="a-btn a-btn--ghost a-btn--sm"
                  disabled={pending || ri === rooms.length - 1}
                  onClick={() => run(() => moveRoom(room.id, 1))}
                  aria-label={`Move ${room.label} down`}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="a-btn a-btn--ghost a-btn--sm"
                  disabled={pending}
                  onClick={() => {
                    const name = prompt("Room name", room.label);
                    if (name && name.trim() !== room.label) run(() => renameRoom(room.id, name));
                  }}
                >
                  Rename
                </button>
                <button
                  type="button"
                  className="a-btn a-btn--danger a-btn--sm"
                  disabled={pending}
                  onClick={() => {
                    if (confirm(`Delete the ${room.label} and its ${gallery.length + (asIs ? 1 : 0)} photos? This can't be undone.`)) run(() => deleteRoom(room.id));
                  }}
                >
                  Delete room
                </button>
              </div>
            </div>

            <div className="pm-grid">
              {gallery.map((ph, i) => (
                <div className="pm-tile" key={ph.id}>
                  <img src={ph.url} alt={ph.alt || `${room.label} photo ${i + 1}`} loading="lazy" />
                  <div className="pm-tile__tags">
                    {tagsFor(ph, room).map((t) => (
                      <span key={t.label} className={`pm-tag${t.gold ? " pm-tag--gold" : ""}`}>
                        {t.label}
                      </span>
                    ))}
                  </div>
                  <div className="pm-tile__bar">
                    <button type="button" className="a-btn a-btn--ghost a-btn--sm" disabled={pending || i === 0} aria-label="Move earlier" onClick={() => run(() => movePhoto(ph.id, -1))}>
                      ←
                    </button>
                    <button
                      type="button"
                      className="a-btn a-btn--ghost a-btn--sm"
                      disabled={pending || i === gallery.length - 1}
                      aria-label="Move later"
                      onClick={() => run(() => movePhoto(ph.id, 1))}
                    >
                      →
                    </button>
                    <span className="grow" />
                    <PhotoMenu>
                      <MenuButton onClick={() => run(() => setCover("room", ph.id))} pressed={(room.coverPhotoId ?? gallery[0]?.id) === ph.id}>
                        Room cover
                      </MenuButton>
                      <MenuButton onClick={() => run(() => setCover("listing", ph.id))} pressed={property.coverPhotoId === ph.id}>
                        Listing card &amp; share photo
                      </MenuButton>
                      <hr />
                      {PICKS.map((p) => (
                        <MenuButton key={p.list} onClick={() => run(() => togglePick(p.list, ph.id))} pressed={property[p.key].includes(ph.id)}>
                          {p.title}
                        </MenuButton>
                      ))}
                      <hr />
                      <MenuButton onClick={() => setEditing(editing === ph.id ? null : ph.id)}>Edit description…</MenuButton>
                      <MenuButton
                        className="danger"
                        onClick={() => {
                          if (confirm("Delete this photo? This can't be undone.")) run(() => deletePhoto(ph.id));
                        }}
                      >
                        Delete photo
                      </MenuButton>
                    </PhotoMenu>
                  </div>
                  {editing === ph.id && <PhotoText photo={ph} pending={pending} onSave={(alt, caption) => run(async () => {
                    const r = await updatePhotoText(ph.id, alt, caption);
                    if (r.ok) setEditing(null);
                    return r;
                  })} />}
                </div>
              ))}
              <DropZone disabled={pending} multiple onFiles={(f) => upload(room.id, "gallery", f)}>
                <b>+ Add photos</b>
                <br />
                Drop files here or click to choose
              </DropZone>
            </div>

            <div className="pm-asis">
              {asIs ? <img src={asIs.url} alt={`${room.label} as it is today`} /> : null}
              <div>
                <b>As it is today</b>
                <div className="a-muted" style={{ fontSize: ".8rem", maxWidth: 420 }}>
                  {property.conceptGallery
                    ? "A real photo of the room now, shown beside the concepts and in “As it stands today”."
                    : "Optional: a photo of the room in its current condition."}
                </div>
                <div className="a-actions" style={{ marginTop: 8 }}>
                  <DropZone compact disabled={pending} onFiles={(f) => upload(room.id, "as-is", f)}>
                    {asIs ? "Replace photo" : "+ Add photo"}
                  </DropZone>
                  {asIs && (
                    <button
                      type="button"
                      className="a-btn a-btn--danger a-btn--sm"
                      disabled={pending}
                      onClick={() => {
                        if (confirm("Remove the “as it is today” photo of this room?")) run(() => deletePhoto(asIs.id));
                      }}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>
        );
      })}

      <form
        className="a-card"
        onSubmit={(e) => {
          e.preventDefault();
          if (!newRoom.trim()) return;
          run(async () => {
            const r = await createRoom(property.id, newRoom);
            if (r.ok) setNewRoom("");
            return r;
          });
        }}
      >
        <h2>Add a room</h2>
        <div className="a-actions">
          <input className="a-input" style={{ maxWidth: 320 }} value={newRoom} onChange={(e) => setNewRoom(e.target.value)} placeholder="e.g. Kitchen" aria-label="Room name" maxLength={60} />
          <button className="a-btn" type="submit" disabled={pending || !newRoom.trim()}>
            Add room
          </button>
        </div>
        {!rooms.length && <p className="a-hint" style={{ marginTop: 10 }}>Add the rooms in the order buyers walk through the home, then add photos to each.</p>}
      </form>
    </div>
  );
}

function PhotoMenu({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  return (
    <details className="pm-menu" ref={ref} onClick={(e) => (e.target as HTMLElement).tagName === "BUTTON" && ref.current?.removeAttribute("open")}>
      <summary className="a-btn a-btn--ghost a-btn--sm" aria-label="Photo options">
        ⋯
      </summary>
      <div className="pm-menu__list">{children}</div>
    </details>
  );
}

function MenuButton({ children, onClick, pressed, className }: { children: ReactNode; onClick: () => void; pressed?: boolean; className?: string }) {
  return (
    <button type="button" className={className} aria-pressed={pressed} onClick={onClick}>
      {children}
    </button>
  );
}

function PhotoText({ photo, pending, onSave }: { photo: PMPhoto; pending: boolean; onSave: (alt: string, caption: string) => void }) {
  const [alt, setAlt] = useState(photo.alt);
  const [caption, setCaption] = useState(photo.caption);
  return (
    <div className="pm-edit">
      <label className="a-label">
        Description for screen readers and Google
        <textarea value={alt} onChange={(e) => setAlt(e.target.value)} maxLength={300} placeholder="e.g. Kitchen with island and garden view" />
      </label>
      <label className="a-label">
        Caption in the photo viewer
        <textarea value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={300} />
      </label>
      <button type="button" className="a-btn a-btn--sm" disabled={pending} onClick={() => onSave(alt, caption)}>
        Save
      </button>
    </div>
  );
}

function DropZone({ children, onFiles, multiple, compact, disabled }: { children: ReactNode; onFiles: (f: FileList) => void; multiple?: boolean; compact?: boolean; disabled?: boolean }) {
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    if (!disabled && e.dataTransfer.files.length) onFiles(e.dataTransfer.files);
  };
  return (
    <label
      className={compact ? "a-btn a-btn--ghost a-btn--sm" : `pm-drop${over ? " pm-drop--over" : ""}`}
      style={compact ? { position: "relative" } : { position: "relative" }}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
      aria-disabled={disabled}
    >
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        multiple={multiple}
        disabled={disabled}
        style={{ position: "absolute", width: 1, height: 1, opacity: 0 }}
        onChange={(e) => {
          if (e.target.files?.length) onFiles(e.target.files);
          if (input.current) input.current.value = "";
        }}
      />
      <span>{children}</span>
    </label>
  );
}
