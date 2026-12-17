import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { getDb, getEnv } from "@/db";
import { ADMIN_LANG_COOKIE, translator, type AdminLang } from "@/lib/admin-i18n";
import { getAdminEmail } from "./access";

/**
 * Call first in every admin page: layouts alone do not protect data. Strangers get a 404.
 */
export async function requireAdmin() {
  const [env, request] = await Promise.all([getEnv(), headers()]);
  const email = await getAdminEmail(env, {
    token: request.get("cf-access-jwt-assertion"),
    host: request.get("host"),
  });
  if (!email) notFound();
  const lang: AdminLang = (await cookies()).get(ADMIN_LANG_COOKIE)?.value === "ar" ? "ar" : "en";
  return { email, db: await getDb(), lang, t: translator(lang) };
}
