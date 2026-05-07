import { createClient } from "@/lib/supabase/Server";
import { HomeLanding } from "@/components/home/HomeLanding";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return <HomeLanding signedIn={!!user} />;
}
