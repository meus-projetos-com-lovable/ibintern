import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, FileArchive, FileSpreadsheet, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { exportacoes as exportacoesApi } from "@/lib/api/endpoints";
import type { Exportacao, TipoExportacao } from "@/lib/api/types";
import type { Role } from "@/store/app-store";

const OPCOES: { tipo: TipoExportacao; titulo: string; descricao: string; roles: Role[] }[] = [
  {
    tipo: "processos_csv",
    titulo: "Planilha de processos (CSV)",
    descricao:
      "Uma linha por processo: aluno, curso, empresa e situação do contrato e do relatório.",
    roles: ["secretaria", "coordenador"],
  },
  {
    tipo: "contratos",
    titulo: "Contratos (ZIP de PDFs)",
    descricao: "O contrato mais recente de cada processo.",
    roles: ["secretaria"],
  },
  {
    tipo: "relatorios",
    titulo: "Relatórios (ZIP de PDFs)",
    descricao: "O relatório mais recente de cada processo.",
    roles: ["secretaria", "coordenador"],
  },
];

const STATUS_PROCESSO = [
  { id: "todos", label: "Todos os status" },
  { id: "aberto", label: "Aberto" },
  { id: "em_andamento", label: "Em andamento" },
  { id: "reprovado", label: "Reprovado" },
  { id: "concluido", label: "Concluído" },
];

const EM_ANDAMENTO = ["pendente", "processando"];

function quando(data: string | null) {
  return data
    ? new Date(data).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })
    : "";
}

/**
 * Exportações geradas em segundo plano: o pedido volta na hora e a lista se atualiza
 * sozinha enquanto houver exportação na fila. O arquivo é baixado por link temporário.
 */
export function ExportacoesPainel({
  role,
  curso,
  unidade,
  descricaoFiltros,
}: {
  role: Role;
  curso?: number;
  unidade?: string;
  descricaoFiltros?: string;
}) {
  const [aberto, setAberto] = useState(false);
  const [tipo, setTipo] = useState<TipoExportacao>("processos_csv");
  const [statusProcesso, setStatusProcesso] = useState("todos");
  const queryClient = useQueryClient();

  const { data: lista = [], isFetching } = useQuery({
    queryKey: ["exportacoes"],
    queryFn: exportacoesApi.listar,
    enabled: aberto,
    // Enquanto algo estiver na fila, consulta o status a cada 3 s.
    refetchInterval: (query) =>
      (query.state.data ?? []).some((e: Exportacao) => EM_ANDAMENTO.includes(e.status))
        ? 3000
        : false,
  });

  const pedir = useMutation({
    mutationFn: () =>
      exportacoesApi.pedir({
        tipo,
        curso,
        unidade,
        status: statusProcesso === "todos" ? undefined : statusProcesso,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["exportacoes"] });
      toast.success("Exportação pedida. Ela aparece na lista abaixo quando ficar pronta.");
    },
    onError: (err: { status?: number }) =>
      toast.error(
        err?.status === 409
          ? "Você já tem exportações na fila. Aguarde terminarem para pedir outra."
          : "Não foi possível pedir a exportação.",
      ),
  });

  const opcoes = OPCOES.filter((o) => o.roles.includes(role));

  return (
    <Sheet open={aberto} onOpenChange={setAberto}>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Download className="h-4 w-4" /> Exportar
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Exportar dados</SheetTitle>
          <SheetDescription>
            O arquivo é preparado em segundo plano e fica disponível por 24 horas.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-4">
          <fieldset className="space-y-2">
            <legend className="mb-1 text-xs font-medium text-muted-foreground">
              O que exportar
            </legend>
            {opcoes.map((o) => (
              <label
                key={o.tipo}
                className={`flex cursor-pointer gap-3 rounded-md border p-3 text-sm ${
                  tipo === o.tipo ? "border-primary bg-primary/5" : ""
                }`}
              >
                <input
                  type="radio"
                  name="tipo-exportacao"
                  value={o.tipo}
                  checked={tipo === o.tipo}
                  onChange={() => setTipo(o.tipo)}
                  className="mt-1 accent-[var(--primary)]"
                />
                <span>
                  <span className="font-medium">{o.titulo}</span>
                  <span className="block text-xs text-muted-foreground">{o.descricao}</span>
                </span>
              </label>
            ))}
          </fieldset>

          <div className="space-y-1.5">
            <label htmlFor="exportar-status" className="text-xs font-medium text-muted-foreground">
              Status do processo
            </label>
            <Select value={statusProcesso} onValueChange={setStatusProcesso}>
              <SelectTrigger id="exportar-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_PROCESSO.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {descricaoFiltros && (
            <p className="text-xs text-muted-foreground">
              Também usa os filtros da tela: <span className="font-medium">{descricaoFiltros}</span>
            </p>
          )}

          <Button
            className="w-full gap-2"
            onClick={() => pedir.mutate()}
            disabled={pedir.isPending}
          >
            {pedir.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Pedir exportação
          </Button>
        </div>

        <div className="mt-8">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-medium">Minhas exportações</h3>
            {isFetching && <RefreshCw className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
          </div>
          {lista.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma exportação ainda.</p>
          ) : (
            <ul className="space-y-2" aria-live="polite">
              {lista.map((e) => (
                <ItemExportacao key={e.id} exportacao={e} />
              ))}
            </ul>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function ItemExportacao({ exportacao }: { exportacao: Exportacao }) {
  const [baixando, setBaixando] = useState(false);
  const Icone = exportacao.tipo === "processos_csv" ? FileSpreadsheet : FileArchive;
  const pronta = exportacao.status === "concluida";

  async function baixar() {
    setBaixando(true);
    try {
      await exportacoesApi.baixar(exportacao.id);
    } catch {
      toast.error("Não foi possível baixar. A exportação pode ter expirado.");
    } finally {
      setBaixando(false);
    }
  }

  return (
    <li className="flex items-center gap-3 rounded-md border p-3 text-sm">
      <Icone className="h-4 w-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{exportacao.tipo_label}</p>
        <p className="text-xs text-muted-foreground">
          {quando(exportacao.criado_em)} ·{" "}
          {pronta ? `${exportacao.total_itens} itens` : exportacao.status_label}
        </p>
      </div>
      {pronta ? (
        <Button
          size="sm"
          variant="outline"
          onClick={baixar}
          disabled={baixando}
          aria-label="Baixar exportação"
        >
          {baixando ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
        </Button>
      ) : EM_ANDAMENTO.includes(exportacao.status) ? (
        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" aria-label="Em andamento" />
      ) : null}
    </li>
  );
}
