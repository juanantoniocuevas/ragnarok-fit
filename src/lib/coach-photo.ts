import { supabase } from "@/integrations/supabase/client";

export const PHOTO_BUCKET = "equipo";
export const COACH_PHOTO_PATH = "coach.jpg";

export function coachPhotoUrl(version?: number): string {
  const { data } = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(COACH_PHOTO_PATH);
  return version ? `${data.publicUrl}?v=${version}` : data.publicUrl;
}
