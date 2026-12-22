import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

/** Opens a private soil report file in a new tab through a short-lived link. */
export async function openSoilFile(path: string, failMessage: string) {
  const { data, error } = await supabase.storage.from("soil-reports").createSignedUrl(path, 600);
  if (error || !data) {
    toast.error(failMessage);
    return;
  }
  window.open(data.signedUrl, "_blank", "noopener");
}

export async function uploadSoilFile(farmerId: string, file: File): Promise<string> {
  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-60);
  const path = `${farmerId}/${crypto.randomUUID()}-${safe}`;
  const up = await supabase.storage.from("soil-reports").upload(path, file);
  if (up.error) throw new Error(up.error.message);
  return path;
}
