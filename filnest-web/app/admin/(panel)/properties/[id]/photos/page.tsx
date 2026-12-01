import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { photoUrl } from "@/lib/supabase/config";
import { PropertyTabs } from "../../PropertyTabs";
import { PhotoManager, type PMPhoto, type PMProperty, type PMRoom } from "./PhotoManager";

export const metadata: Metadata = { title: "Rooms & photos" };

export default async function PhotosPage({ params }: PageProps<"/admin/properties/[id]/photos">) {
  const { db } = await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const [{ data: p, error }, { data: rooms }, { data: photos }] = await Promise.all([
    db.from("properties").select("id, slug, status, short_title, concept_gallery, cover_photo_id, mosaic, compare, fact_sheet").eq("id", id).maybeSingle(),
    db.from("rooms").select("id, slug, label, cover_photo_id, position, created_at").eq("property_id", id).order("position").order("created_at"),
    db.from("photos").select("id, room_id, kind, storage_path, alt, caption, width, height, position, created_at").eq("property_id", id).order("position").order("created_at"),
  ]);
  if (error) throw new Error(error.message);
  if (!p) notFound();

  const property: PMProperty = {
    id: p.id,
    slug: p.slug,
    status: p.status,
    conceptGallery: p.concept_gallery,
    coverPhotoId: p.cover_photo_id,
    mosaic: p.mosaic,
    compare: p.compare,
    factSheet: p.fact_sheet,
  };
  const pmRooms: PMRoom[] = (rooms ?? []).map((r) => ({ id: r.id, slug: r.slug, label: r.label, coverPhotoId: r.cover_photo_id }));
  const pmPhotos: PMPhoto[] = (photos ?? []).map((ph) => ({
    id: ph.id,
    roomId: ph.room_id,
    kind: ph.kind,
    url: photoUrl(ph.storage_path),
    alt: ph.alt,
    caption: ph.caption,
  }));

  return (
    <>
      <div className="a-crumb">
        <Link href="/admin/properties">Listings</Link> / {p.short_title}
      </div>
      <div className="a-head">
        <div>
          <h1>{p.short_title}</h1>
          <PropertyTabs id={p.id} active="photos" />
        </div>
      </div>
      <PhotoManager property={property} rooms={pmRooms} photos={pmPhotos} />
    </>
  );
}
