import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type AppRole = Database["public"]["Enums"]["app_role"];
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];

export interface Me {
  id: string;
  profile: Profile | null;
  roles: AppRole[];
  centreId: string | null;
}

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

/** For list queries: never null. */
function list<T>(res: { data: T[] | null; error: { message: string } | null }): T[] {
  if (res.error) throw new Error(res.error.message);
  return res.data ?? [];
}

export const meQueryOptions = queryOptions({
  queryKey: ["me"],
  staleTime: 60_000,
  queryFn: async (): Promise<Me | null> => {
    const { data } = await supabase.auth.getSession();
    const uid = data.session?.user.id;
    if (!uid) return null;
    const [profile, roles, staff] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", uid).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", uid),
      supabase.from("rbk_staff").select("centre_id").eq("user_id", uid).maybeSingle(),
    ]);
    return {
      id: uid,
      profile: check(profile),
      roles: list(roles).map((r) => r.role),
      centreId: check(staff)?.centre_id ?? null,
    };
  },
});

export const centresQueryOptions = queryOptions({
  queryKey: ["centres"],
  queryFn: async () => list(await supabase.from("rbk_centres").select("*").order("district").order("name")),
});

export const myRequestsQueryOptions = queryOptions({
  queryKey: ["soil-requests", "mine"],
  queryFn: async () => {
    const { data } = await supabase.auth.getSession();
    const uid = data.session?.user.id ?? "";
    return list(
      await supabase
        .from("soil_requests")
        .select("id, request_code, status, village, created_at, centre:rbk_centres(name), report:soil_reports(id, ph, nitrogen_kg_ha, phosphorus_kg_ha, potassium_kg_ha)")
        .eq("farmer_id", uid)
        .order("created_at", { ascending: false })
        .limit(100),
    );
  },
});

export const requestDetailQueryOptions = (id: string) =>
  queryOptions({
    queryKey: ["soil-requests", "detail", id],
    queryFn: async () =>
      check(
        await supabase
          .from("soil_requests")
          .select("*, centre:rbk_centres(name, village, district, phone), report:soil_reports(*), updates:soil_request_updates(id, status, note, created_at)")
          .eq("id", id)
          .order("created_at", { referencedTable: "soil_request_updates", ascending: true })
          .maybeSingle(),
      ),
  });

/** Requests for one RBK centre, or every request when centreId is null (admins). */
export const staffRequestsQueryOptions = (centreId: string | null) =>
  queryOptions({
    queryKey: ["soil-requests", "staff", centreId],
    queryFn: async () => {
      let q = supabase
        .from("soil_requests")
        .select("*, farmer:profiles(full_name, mobile, village), centre:rbk_centres(name), report:soil_reports(id)")
        .order("created_at", { ascending: false })
        .limit(200);
      if (centreId) q = q.eq("centre_id", centreId);
      return list(await q);
    },
  });

export const adminOverviewQueryOptions = queryOptions({
  queryKey: ["admin", "overview"],
  queryFn: async () => {
    const count = async (table: "profiles" | "soil_requests" | "soil_reports" | "rbk_centres") => {
      const res = await supabase.from(table).select("*", { count: "exact", head: true });
      if (res.error) throw new Error(res.error.message);
      return res.count ?? 0;
    };
    const [accounts, requests, reports, centres, activity] = await Promise.all([
      count("profiles"),
      count("soil_requests"),
      count("soil_reports"),
      count("rbk_centres"),
      supabase
        .from("soil_request_updates")
        .select("id, status, note, created_at, request:soil_requests(request_code, village)")
        .order("created_at", { ascending: false })
        .limit(15),
    ]);
    return { accounts, requests, reports, centres, activity: list(activity) };
  },
});

export const adminAccountsQueryOptions = (search: string) =>
  queryOptions({
    queryKey: ["admin", "accounts", search],
    queryFn: async () => {
      let q = supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(50);
      const term = search.replace(/[%,()]/g, "").trim();
      if (term) q = q.or(`full_name.ilike.%${term}%,mobile.ilike.%${term}%,village.ilike.%${term}%`);
      const profiles = list(await q);
      const ids = profiles.map((p) => p.id);
      const [roles, staff] = await Promise.all([
        supabase.from("user_roles").select("user_id, role").in("user_id", ids),
        supabase.from("rbk_staff").select("user_id, centre_id").in("user_id", ids),
      ]);
      const roleRows = list(roles);
      const staffRows = list(staff);
      return profiles.map((p) => ({
        ...p,
        roles: roleRows.filter((r) => r.user_id === p.id).map((r) => r.role),
        centreId: staffRows.find((s) => s.user_id === p.id)?.centre_id ?? null,
      }));
    },
  });
