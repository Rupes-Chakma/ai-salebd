import { supabase } from "./supabase";

export const testSupabaseConnection = async () => {
  try {
    const { error } = await supabase.from("categories").select("id").limit(1);

    if (error) {
      console.error("Supabase Test Failed:", error.message);
      return false;
    }

    console.log("Supabase Connected Successfully!");
    return true;
  } catch (error) {
    console.error("Connection Error:", error.message);
    return false;
  }
};
