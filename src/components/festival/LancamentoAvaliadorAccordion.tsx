import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { CATEGORIAS, ORDEM_SUBQUESITOS } from "@/lib/fequajuce";
import { CheckCircle2, Minus, Plus, Save } from "lucide-react";

function NotaInput({
  valor,
  isNotaBaixa,
  busy,
  onChange,
}: {
  valor: number;
  isNotaBaixa: boolean;
  busy: boolean;
  onChange: (valor: string) => void;
}) {
  const [texto, setTexto] = useState(String(valor));

  useEffect(() => {
    setTexto(String(valor));
  }, [valor]);

  return (
    <Input
      type="number"
      step="0.1"
      min="0"
      max="10"
      value={texto}
      onChange={(e) => {
        setTexto(e.target.value);
        // Só propaga quando há valor numérico válido (permite vazio durante edição)
        if (e.target.value !== "" && !isNaN(parseFloat(e.target.value.replace(",", ".")))) {
          onChange(e.target.value);
        }
      }}
      onBlur={() => {
        // Ao sair do campo, se vazio ou inválido, restaura valor atual
        if (texto === "" || isNaN(parseFloat(texto.replace(",", ".")))) {
          setTexto(String(valor));
        }
      }}
      className={`h-8 px-1 text-center font-mono text-xs font-bold ${
        isNotaBaixa ? "bg-blue-100 dark:bg-blue-900/30" : ""
      }`}
      disabled={busy}
    />
  );
}

type ValoresAvaliador = Record<string, Record<string, number>>;

type Props = {
  busy: boolean;
  dirty: boolean;
  grupo: string;
  jurado: string;
  onAdjust: (jurado: string, cat: string, sub: string, delta: number) => void;
  onSave: (jurado: string) => void;
  onSetNota: (jurado: string, cat: string, sub: string, valor: string) => void;
  salvo: boolean;
  step: number;
  valores: ValoresAvaliador;
};

const NOTA_MIN = 0;
const NOTA_MAX = 10;

export function LancamentoAvaliadorAccordion({
  busy,
  dirty,
  grupo,
  jurado,
  onAdjust,
  onSave,
  onSetNota,
  salvo,
  step,
  valores,
}: Props) {
  return (
    <AccordionItem
      value={jurado}
      className="overflow-hidden rounded-md border border-primary/15 bg-card shadow-soft"
    >
      <AccordionTrigger className="px-4 py-3 hover:no-underline">
        <div className="flex w-full flex-wrap items-center justify-between gap-3 pr-3 text-left">
          <div>
            <p className="text-base font-semibold text-foreground">{jurado}</p>
            <p className="text-xs text-muted-foreground">{grupo}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {dirty ? (
              <span className="rounded-full bg-amber-500/15 px-2.5 py-1 font-medium text-amber-700 dark:text-amber-300">
                Alterações não salvas
              </span>
            ) : salvo ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2.5 py-1 font-medium text-success">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Salvo
              </span>
            ) : (
              <span className="rounded-full bg-secondary px-2.5 py-1 font-medium text-muted-foreground">
                Pendente
              </span>
            )}
          </div>
        </div>
      </AccordionTrigger>

      <AccordionContent className="border-t border-border/60 px-4 pb-4 pt-4">
        <div className="space-y-4">
          {CATEGORIAS.map((cat) => (
            <section key={cat} className="rounded-md border border-border bg-background/70 p-3">
              <h4 className="mb-3 text-sm font-bold uppercase tracking-wide text-primary">
                {cat}
              </h4>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {ORDEM_SUBQUESITOS[cat].map((sub) => {
                  const valor = valores[cat]?.[sub] ?? 10;
                  const isNotaBaixa = valor <= 7.9;
                  return (
                    <div key={sub} className="space-y-1">
                      <Label className="text-[10px] leading-tight">{sub}</Label>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-8 w-8 shrink-0"
                          onClick={() => onAdjust(jurado, cat, sub, -step)}
                          disabled={busy || valor <= NOTA_MIN}
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </Button>
                        <Input
                          type="number"
                          step="0.1"
                          min="0"
                          max="10"
                          value={valores[cat]?.[sub] ?? 10}
                          onChange={(e) => onSetNota(jurado, cat, sub, e.target.value)}
                          className={`h-8 px-1 text-center font-mono text-xs font-bold ${
                            isNotaBaixa ? "bg-blue-100 dark:bg-blue-900/30" : ""
                          }`}
                          disabled={busy}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-8 w-8 shrink-0"
                          onClick={() => onAdjust(jurado, cat, sub, step)}
                          disabled={busy || valor >= NOTA_MAX}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-4 flex justify-end">
          <Button onClick={() => onSave(jurado)} disabled={busy} className="bg-gradient-primary">
            <Save className="mr-2 h-4 w-4" />
            {busy ? "Salvando..." : `Salvar notas de ${jurado}`}
          </Button>
        </div>
      </AccordionContent>
    </AccordionItem>
  );
}
