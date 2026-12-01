"use client";

import Link from "next/link";
import type { ComponentProps } from "react";

/** Link to a listing's gallery that opens on a given room (read by <Gallery>). */
export function RoomLink({ room, ...props }: ComponentProps<typeof Link> & { room: string }) {
  return (
    <Link
      {...props}
      onClick={() => {
        try {
          sessionStorage.setItem("room", room);
        } catch {
          /* private mode: the gallery just opens on "All" */
        }
      }}
    />
  );
}
