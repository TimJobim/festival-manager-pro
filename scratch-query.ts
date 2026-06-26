import { supabase } from './src/integrations/supabase/client';

async function main() {
  const { data, error } = await supabase
    .from('notas')
    .select('*, festivais(nome, cidade)')
    .ilike('quadrilha', '%ARRASTA%PE%');

  if (error) {
    console.error(error);
  } else {
    console.log(JSON.stringify(data, null, 2));
  }
}

main();
