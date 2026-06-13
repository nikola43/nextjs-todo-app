import { redirect } from "next/navigation";

// File management now lives in the login-gated admin UI.
export default function FilesRedirect() {
  redirect("/admin");
}
