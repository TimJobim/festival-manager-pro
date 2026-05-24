import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintScreenBlocker() {
  const [isBlocked, setIsBlocked] = useState(false);

  useEffect(() => {
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === "PrintScreen") {
        e.preventDefault();
        setIsBlocked(true);
        navigator.clipboard.writeText("A captura de tela foi bloqueada por motivos de segurança.");
      }
    };

    // Tenta interceptar no keydown também
    const handleKeyDown = (e: KeyboardEvent) => {
      // Bloqueia Ctrl+P ou Ctrl+S (Imprimir / Salvar)
      if (e.ctrlKey && (e.key === "p" || e.key === "s" || e.key === "P" || e.key === "S")) {
        e.preventDefault();
        setIsBlocked(true);
      }
      
      // Bloqueia atalhos comuns do Mac para screenshot (Cmd+Shift+3/4/5)
      if (e.metaKey && e.shiftKey && (e.key === "3" || e.key === "4" || e.key === "5")) {
        e.preventDefault();
        setIsBlocked(true);
      }
    };

    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  if (!isBlocked) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-red-600 p-4 text-center text-white backdrop-blur-md">
      <div className="flex max-w-md flex-col items-center gap-6 rounded-2xl bg-white/10 p-8 shadow-2xl backdrop-blur-xl">
        <div className="rounded-full bg-white/20 p-4">
          <AlertTriangle className="h-16 w-16 text-white" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-bold uppercase tracking-wider">Atenção!</h2>
          <p className="text-lg font-medium text-white/90">
            Não é permitido realizar capturas de tela neste sistema por questões de segurança e privacidade.
          </p>
        </div>
        <Button 
          variant="secondary" 
          size="lg" 
          className="mt-4 w-full bg-white text-red-600 hover:bg-white/90 font-bold"
          onClick={() => setIsBlocked(false)}
        >
          Entendi
        </Button>
      </div>
    </div>
  );
}
