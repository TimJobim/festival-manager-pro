import { VERSION } from "@/lib/version";

export function SareFooter() {
  return (
    <footer className="border-t border-border bg-card/50 py-6 text-center text-xs text-muted-foreground">
      <p>Desenvolvido por Helyson Lucas Bezerra Braz · Suporte (88) 99910-3175</p>
      <p className="mt-1">Federação de Quadrilhas Juninas do Ceará — FEQUAJUCE © 2026</p>
      <p className="mt-2 font-mono text-[10px] opacity-50">WebSARE {VERSION}</p>
    </footer>
  );
}
