import { supabase } from './src/integrations/supabase/client';

async function main() {
  const { data, error } = await supabase
    .from("festivais")
    .select("id, nome, notas(quadrilha)")
    .limit(2);

  if (error) {
    console.error(error);
  } else {
    // just to see the structure
    console.log(JSON.stringify(data, null, 2));
  }
}

main();
