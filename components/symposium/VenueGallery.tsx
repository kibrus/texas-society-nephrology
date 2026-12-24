"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui";
import styles from "@/app/annual-symposium/am.module.css";

// Resort photo album: a mosaic of five photos plus whatever is passed as
// children (the "welcome" card), and a full-screen viewer for all of them.

export type VenuePhoto = {
  src: string;
  alt: string;
  caption: string;
  wide?: boolean; // the 1600x700 photo; the rest are 700x500
};

const AREAS = ["a", "b", "c", "d", "e"] as const;
const SIZES: Record<(typeof AREAS)[number], string> = {
  a: "(max-width: 900px) 100vw, 50vw",
  b: "(max-width: 900px) 50vw, 25vw",
  c: "(max-width: 900px) 50vw, 25vw",
  d: "(max-width: 900px) 50vw, 25vw",
  e: "(max-width: 900px) 50vw, 50vw",
};

export function VenueGallery({
  photos,
  featured,
  children,
}: {
  photos: VenuePhoto[];
  // Indexes into `photos` for the five mosaic tiles, largest first.
  featured: [number, number, number, number, number];
  children?: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState(false);

  const show = (i: number) => {
    setAt(i);
    setOpen(true);
    dialog.current?.showModal();
  };
  const step = useCallback(
    (by: number) => setAt((i) => (i + by + photos.length) % photos.length),
    [photos.length],
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, step]);

  // Keep the current thumbnail in view.
  useEffect(() => {
    if (!open) return;
    strip.current
      ?.querySelector<HTMLElement>("[aria-current='true']")
      ?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [at, open]);

  const photo = photos[at];

  return (
    <>
      <div className={styles.mosaic}>
        {featured.map((index, i) => {
          const p = photos[index];
          const area = AREAS[i];
          return (
            <button
              key={p.src}
              type="button"
              onClick={() => show(index)}
              className={`${styles.tile} ${styles[area]} rv`}
              style={{ transitionDelay: `${i * 0.06}s` }}
              aria-label={`${p.caption}. Open the photo album.`}
            >
              <Image src={p.src} alt="" fill sizes={SIZES[area]} />
              <span className={styles.tileCaption}>{p.caption}</span>
            </button>
          );
        })}
        {children}
      </div>

      <div className={`${styles.albumRow} rv`}>
        <button type="button" onClick={() => show(0)} className="btn btn-glass">
          <Icon name="image" size={17} /> See all {photos.length} photos
        </button>
      </div>

      <dialog
        ref={dialog}
        className={styles.viewer}
        aria-label="Resort photo album"
        onClose={() => setOpen(false)}
        onClick={(e) => {
          // A click on the dark backdrop closes the album.
          if (e.target === dialog.current) dialog.current?.close();
        }}
      >
        {open && (
          <div className={styles.viewerInner}>
            <div className={styles.viewerBar}>
              <p aria-live="polite">
                <b>{photo.caption}</b>
                <span>
                  {at + 1} of {photos.length}
                </span>
              </p>
              <button
                type="button"
                onClick={() => dialog.current?.close()}
                className={styles.viewerBtn}
                aria-label="Close the photo album"
              >
                <Icon name="close" size={20} />
              </button>
            </div>

            <div className={styles.stage}>
              <button
                type="button"
                onClick={() => step(-1)}
                className={`${styles.viewerBtn} ${styles.prev}`}
                aria-label="Previous photo"
              >
                <Icon name="arrow" size={20} className="rotate-180" />
              </button>
              <Image
                key={photo.src}
                src={photo.src}
                alt={photo.alt}
                width={photo.wide ? 1600 : 700}
                height={photo.wide ? 700 : 500}
                sizes="(max-width: 1100px) 100vw, 1000px"
                className={styles.stageImg}
              />
              <button
                type="button"
                onClick={() => step(1)}
                className={`${styles.viewerBtn} ${styles.next}`}
                aria-label="Next photo"
              >
                <Icon name="arrow" size={20} />
              </button>
            </div>

            <div ref={strip} className={styles.strip}>
              {photos.map((p, i) => (
                <button
                  key={p.src}
                  type="button"
                  onClick={() => setAt(i)}
                  aria-label={`Show photo ${i + 1}: ${p.caption}`}
                  aria-current={i === at}
                  className={styles.thumb}
                >
                  <Image src={p.src} alt="" fill sizes="96px" />
                </button>
              ))}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
