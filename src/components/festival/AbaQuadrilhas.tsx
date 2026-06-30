import { useState, useEffect, useRef, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Trash2, Users, Pencil, Save, X, AlertCircle, ChevronUp, ChevronDown } from "lucide-react";
import type { Quadrilha } from "@/hooks/useFestivalData";
import { formatDateBR, getQuadrilhaBaseNome, getQuadrilhaLabel } from "@/lib/fequajuce";
import { CIDADES_CEARA } from "@/lib/cidades-ceara";
import { QUADRILHAS_ADULTA, QUADRILHAS_INFANTIL } from "@/lib/quadrilhas-cadastradas";
import type { QuadrilhaCadastrada } from "@/lib/quadrilhas-cadastradas";
import { useAuth } from "@/hooks/useAuth";
import { logAdminAction } from "@/lib/audit";


export function AbaQuadrilhas({
  festivalId,
  quadrilhas,
  cidadePadrao,
  dataPadrao,
  observacoes,
  categoriaFestival,
  onChange,
}: {
  festivalId: string;
  quadrilhas: Quadrilha[];
  cidadePadrao: string;
  dataPadrao: string;
  observacoes: string;
  categoriaFestival: string;
  onChange: () => void;
}) {
  const { user, profile, isAdmin } = useAuth();
  const [nome, setNome] = useState("");
  const [cidade, setCidade] = useState("");
  const [data, setData] = useState(dataPadrao);
  const [busy, setBusy] = useState(false);

  // Autocomplete state
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const listaQuadrilhas: QuadrilhaCadastrada[] =
    categoriaFestival === "Infantil" ? QUADRILHAS_INFANTIL : QUADRILHAS_ADULTA;

  const sugestoesFiltradas = nome.trim().length > 0
    ? listaQuadrilhas.filter((q) =>
        q.nome.toUpperCase().includes(nome.toUpperCase())
      )
    : listaQuadrilhas;

  function selecionarSugestao(q: QuadrilhaCadastrada) {
    setNome(q.nome);
    setCidade(q.cidade);
    setShowSuggestions(false);
    setHighlightIdx(-1);
  }

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Scroll highlighted item into view
  useEffect(() => {
    if (highlightIdx >= 0 && listRef.current) {
      const item = listRef.current.children[highlightIdx] as HTMLElement;
      item?.scrollIntoView({ block: "nearest" });
    }
  }, [highlightIdx]);

  function handleNomeKeyDown(e: React.KeyboardEvent) {
    if (!showSuggestions) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightIdx((prev) => Math.min(prev + 1, sugestoesFiltradas.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightIdx((prev) => Math.max(prev - 1, 0));
    } else if (e.key === "Enter" && highlightIdx >= 0 && highlightIdx < sugestoesFiltradas.length) {
      e.preventDefault();
      selecionarSugestao(sugestoesFiltradas[highlightIdx]);
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
    }
  }

  // Estado de confirmação de exclusão
  const [confirmDeleteQuadrilha, setConfirmDeleteQuadrilha] = useState<{ id: string; nome: string } | null>(null);

  // Estados de edição inline
  const [editId, setEditId] = useState<string | null>(null);
  const [eNome, setENome] = useState("");
  const [eCidade, setECidade] = useState("");
  const [eData, setEData] = useState("");

  async function adicionar(e: React.FormEvent) {
    e.preventDefault();
    if (!nome.trim()) return;
    const cid = (cidade.trim() || cidadePadrao).trim();
    const novoRotulo = getQuadrilhaLabel({ nome, cidade: cid });

    if (quadrilhas.some((q) => q.nome === novoRotulo)) {
      toast.error("Já existe uma quadrilha com esse nome e cidade.");
      return;
    }

    setBusy(true);
    const { error } = await supabase.from("quadrilhas").insert({
      festival_id: festivalId,
      nome: novoRotulo,
      cidade: cid,
      data_apresentacao: data,
    });
    setBusy(false);
    if (error) toast.error(error.message);
    else {
      toast.success(`Quadrilha "${novoRotulo}" cadastrada`);
      if (profile && user) {
        logAdminAction(
          { id: user.id, nome: profile.nome, email: profile.email },
          "Cadastrou quadrilha",
          `Quadrilha: ${novoRotulo}`,
        );
      }
      setNome("");
      setCidade("");
      onChange();
    }
  }

  function iniciarEdicao(q: Quadrilha) {
    setEditId(q.id);
    setENome(getQuadrilhaBaseNome(q.nome, q.cidade));
    setECidade(q.cidade);
    setEData(q.data_apresentacao);
  }

  async function salvarEdicao(qOriginal: Quadrilha) {
    if (!eNome.trim() || !eCidade.trim()) {
      toast.error("Nome e cidade são obrigatórios");
      return;
    }
    const novoRotulo = getQuadrilhaLabel({ nome: eNome, cidade: eCidade });

    if (
      novoRotulo !== qOriginal.nome &&
      quadrilhas.some((q) => q.nome === novoRotulo && q.id !== qOriginal.id)
    ) {
      toast.error("Já existe outra quadrilha com esse nome e cidade.");
      return;
    }

    setBusy(true);
    const { error } = await supabase
      .from("quadrilhas")
      .update({
        nome: novoRotulo,
        cidade: eCidade.trim(),
        data_apresentacao: eData,
      })
      .eq("id", qOriginal.id);

    // se o rótulo mudou, atualizamos as notas/penalidades para o novo grupo
    if (!error && novoRotulo !== qOriginal.nome) {
      await supabase
        .from("notas")
        .update({ grupo: novoRotulo })
        .eq("festival_id", festivalId)
        .eq("grupo", qOriginal.nome);
      await supabase
        .from("penalidades")
        .update({ grupo: novoRotulo })
        .eq("festival_id", festivalId)
        .eq("grupo", qOriginal.nome);
    }

    setBusy(false);
    if (error) toast.error(error.message);
    else {
      toast.success("Quadrilha atualizada");
      if (profile && user) {
        logAdminAction(
          { id: user.id, nome: profile.nome, email: profile.email },
          "Editou quadrilha",
          `De: ${qOriginal.nome} → Para: ${novoRotulo}`,
        );
      }
      setEditId(null);
      onChange();
    }
  }

  async function remover(id: string, nm: string) {
    setBusy(true);
    const { error } = await supabase.from("quadrilhas").delete().eq("id", id);
    if (error) toast.error(error.message);
    else {
      await supabase.from("notas").delete().eq("festival_id", festivalId).eq("grupo", nm);
      await supabase.from("penalidades").delete().eq("festival_id", festivalId).eq("grupo", nm);
      toast.success("Quadrilha removida");
      if (profile && user) {
        logAdminAction(
          { id: user.id, nome: profile.nome, email: profile.email },
          "Removeu quadrilha",
          `Quadrilha: ${nm}`,
        );
      }
      onChange();
    }
    setConfirmDeleteQuadrilha(null);
    setBusy(false);
  }

  return (
    <div className="space-y-6">
      <Card className="border-primary/20 bg-card p-6">
        <h2 className="font-display text-2xl font-bold">Cadastro de Quadrilhas</h2>
        <p className="text-sm text-muted-foreground">
          O nome final é gravado como <strong>"Nome - Cidade"</strong> para diferenciar
          grupos homônimos de cidades distintas.
        </p>

        <form onSubmit={adicionar} className="mt-4 grid gap-3 sm:grid-cols-[2fr_1fr_1fr_auto]">
          <div ref={wrapperRef} style={{ position: "relative" }}>
            <Label>Nome da quadrilha</Label>
            <Input
              value={nome}
              onChange={(e) => {
                setNome(e.target.value);
                setShowSuggestions(true);
                setHighlightIdx(-1);
              }}
              onFocus={() => setShowSuggestions(true)}
              onKeyDown={handleNomeKeyDown}
              required
              placeholder="Digite para buscar ou inserir nova..."
              autoComplete="off"
            />
            {showSuggestions && (
              <ul
                ref={listRef}
                className="absolute z-50 mt-1 max-h-56 w-full overflow-y-auto rounded-md border border-border bg-popover shadow-lg"
              >
                {sugestoesFiltradas.length > 0 ? (
                  sugestoesFiltradas.map((q, idx) => (
                    <li
                      key={`${q.nome}-${q.cidade}`}
                      className={`cursor-pointer px-3 py-2 text-sm transition-colors ${
                        idx === highlightIdx
                          ? "bg-primary/15 text-primary font-semibold"
                          : "hover:bg-muted"
                      }`}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        selecionarSugestao(q);
                      }}
                      onMouseEnter={() => setHighlightIdx(idx)}
                    >
                      {q.nome}{" "}
                      <span className="text-muted-foreground">({q.cidade})</span>
                    </li>
                  ))
                ) : (
                  <li className="px-3 py-2 text-sm text-muted-foreground italic">
                    Nenhuma quadrilha encontrada — será inserida como nova
                  </li>
                )}
              </ul>
            )}
          </div>
          <div>
            <Label>Cidade</Label>
            <Input
              value={cidade}
              onChange={(e) => setCidade(e.target.value)}
              placeholder="Ex: FORTALEZA"
              list="cidades-ceara-quadrilhas"
              autoComplete="off"
            />
            <datalist id="cidades-ceara-quadrilhas">
              {CIDADES_CEARA.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
          <div>
            <Label>Apresentação</Label>
            <Input type="date" value={data} onChange={(e) => setData(e.target.value)} />
          </div>
          <div className="flex items-end">
            <Button type="submit" disabled={busy} className="w-full bg-gradient-primary">
              <Plus className="mr-2 h-4 w-4" /> Adicionar
            </Button>
          </div>
        </form>
      </Card>

      <Card className="border-primary/20 bg-card p-6">
        <div className="mb-3 flex items-center gap-2">
          <Users className="h-5 w-5 text-primary" />
          <h3 className="font-display text-lg font-semibold">
            {quadrilhas.length} quadrilha{quadrilhas.length === 1 ? "" : "s"} cadastrada{quadrilhas.length === 1 ? "" : "s"}
          </h3>
        </div>
        {quadrilhas.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Nenhuma quadrilha ainda — cadastre acima.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Cidade</TableHead>
                  <TableHead>Apresentação</TableHead>
                  <TableHead className="w-32 text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {quadrilhas.map((q) => {
                  const editando = editId === q.id;
                  return (
                    <TableRow key={q.id}>
                      {editando ? (
                        <>
                          <TableCell>
                            <Input value={eNome} onChange={(e) => setENome(e.target.value)} />
                          </TableCell>
                          <TableCell>
                            <Input
                              value={eCidade}
                              onChange={(e) => setECidade(e.target.value)}
                              list="cidades-ceara-quadrilhas"
                              autoComplete="off"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="date"
                              value={eData}
                              onChange={(e) => setEData(e.target.value)}
                            />
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => salvarEdicao(q)}
                              disabled={busy}
                            >
                              <Save className="h-4 w-4 text-primary" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setEditId(null)}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </>
                      ) : (
                        <>
                          <TableCell className="font-medium">{q.nome}</TableCell>
                          <TableCell>{q.cidade}</TableCell>
                          <TableCell>{formatDateBR(q.data_apresentacao)}</TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => iniciarEdicao(q)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setConfirmDeleteQuadrilha({ id: q.id, nome: q.nome })}
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      {/* Modal de confirmação de exclusão de quadrilha */}
      <AlertDialog open={!!confirmDeleteQuadrilha} onOpenChange={(o) => !o && setConfirmDeleteQuadrilha(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir quadrilha?</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir a quadrilha <strong>{confirmDeleteQuadrilha?.nome}</strong>?
              Todas as notas e penalidades vinculadas a ela serão apagadas permanentemente.
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              disabled={busy}
              onClick={() => {
                if (confirmDeleteQuadrilha) remover(confirmDeleteQuadrilha.id, confirmDeleteQuadrilha.nome);
              }}
            >
              {busy ? "Excluindo..." : "Sim, excluir"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Observações Gerais */}
      <ObservacoesGerais
        festivalId={festivalId}
        observacoesIniciais={observacoes}
        onChange={onChange}
      />
    </div>
  );
}

function ObservacoesGerais({
  festivalId,
  observacoesIniciais,
  onChange,
}: {
  festivalId: string;
  observacoesIniciais: string;
  onChange: () => void;
}) {
  const [open, setOpen] = useState(true);
  const [texto, setTexto] = useState(observacoesIniciais);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setTexto(observacoesIniciais);
  }, [observacoesIniciais]);

  async function salvar() {
    setBusy(true);
    const { error } = await supabase
      .from("festivais")
      .update({ observacoes: texto })
      .eq("id", festivalId);
    setBusy(false);
    if (error) toast.error("Erro ao salvar observações: " + error.message);
    else {
      toast.success("Observações salvas com sucesso!");
      onChange();
    }
  }

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <Card className="border-amber-300/40 bg-card p-0 overflow-hidden">
        <CollapsibleTrigger asChild>
          <button
            type="button"
            className="flex w-full items-center justify-between px-6 py-4 text-left hover:bg-muted/30 transition-colors"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-amber-500" />
              <h3 className="font-display text-base font-bold">
                Observações Gerais (Opcional)
              </h3>
            </div>
            {open ? (
              <ChevronUp className="h-4 w-4 text-muted-foreground" />
            ) : (
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            )}
          </button>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <div className="border-t border-border/40 px-6 pb-5 pt-3">
            <p className="mb-3 text-sm text-muted-foreground">
              Registre abaixo quaisquer ocorrências que afetem grupos ou o festival como um todo.
              Essas observações constarão na auditoria final.
            </p>
            <Textarea
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Ex: quadrilha foi penalizada, houve atraso na apresentação..."
              rows={5}
              className="resize-y"
            />
            <div className="mt-3 flex justify-end">
              <Button
                onClick={salvar}
                disabled={busy}
                className="bg-gradient-primary"
              >
                <Save className="mr-2 h-4 w-4" />
                {busy ? "Salvando..." : "Salvar Observações"}
              </Button>
            </div>
          </div>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}
