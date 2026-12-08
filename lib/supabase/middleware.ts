import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_URL, SUPABASE_ANON_KEY, supabaseConfigured } from "@/lib/env";

// Which role may open which area. This only routes users; the database (RLS + functions) is the real guard.
const AREAS: Record<string, string[]> = {
  "/learner": ["learner", "admin"],
  "/coach": ["coach", "admin"],
  "/pool": ["pool_operator", "admin"],
  "/admin": ["admin"],
  "/guardian": ["learner", "admin"],
  "/kid": ["child"],
};

export async function updateSession(request: NextRequest) {
  // Never take the whole site down: without configuration, let pages render their setup notice.
  if (!supabaseConfigured()) {
    console.error("AquaLink: NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY missing at build time");
    return NextResponse.next({ request });
  }
  try {
    return await guard(request);
  } catch (e) {
    console.error("AquaLink middleware error", e);
    return NextResponse.next({ request });   // pages still check the session themselves
  }
}

async function guard(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  const { data: { user } } = await supabase.auth.getUser();
  const path = request.nextUrl.pathname;
  const go = (to: string, denied = false) => {
    const url = request.nextUrl.clone();
    url.pathname = to;
    url.search = "";
    if (denied) url.searchParams.set("denied", "1");
    if (to === "/login") url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  };
  const area = Object.keys(AREAS).find((a) => path === a || path.startsWith(a + "/"));
  if (path === "/kid/login" || path.startsWith("/auth/")) return response;

  if (!user) return area ? go(area === "/kid" ? "/kid/login" : "/login") : response;

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  const role = profile?.role as string | undefined;
  // a child account only ever sees its own app
  if (role === "child") return area === "/kid" ? response : go("/kid");
  if (area && (!role || !AREAS[area].includes(role))) return go("/", true);
  return response;
}
