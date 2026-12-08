import "server-only";
import { headers } from "next/headers";

export const APK_URL = "https://github.com/sstaher97-tech/aqualink/releases/download/android-latest/AquaLink-Swimmer.apk";
/** True when the page is shown inside the AquaLink Android app (its WebView adds "AquaLinkApp/" to the user agent). */
export async function inApp() {
  return ((await headers()).get("user-agent") ?? "").includes("AquaLinkApp/");
}
