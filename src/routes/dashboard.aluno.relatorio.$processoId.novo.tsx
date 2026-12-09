import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RelatorioForm } from "@/components/relatorio-form";
import { AlertCircle, ArrowLeft, CheckCircle2, Clock, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { processos as processosApi, relatorios as relatoriosApi } from "@/lib/api/endpoints";
import type { FormRelatorio } from "@/lib/api/types";
import { ultimaJustificativa } from "@/lib/estagio";

export const Route = createFileRoute("/dashboard/aluno/relatorio/$processoId/novo")({
  head: () => ({
    meta: [
      { title: "Preencher Relatório de Estágio — Ibmec Estágios" },
      {
        name: "description",
        content: "Preencha e envie o relatório de atividades do seu estágio.",
      },
    ],
  }),
  component: NovoRelatorioPage,
});

function NovoRelatorioPage() {
  const { processoId } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pid = Number(processoId);

  const { data: processo, isLoading } = useQuery({
    queryKey: ["processos", "detalhe", pid],
    queryFn: () => processosApi.detalhe(pid),
    enabled: Number.isInteger(pid) && pid > 0,
  });

  const enviarRelatorio = useMutation({
    mutationFn: (form: FormRelatorio) => relatoriosApi.enviar(pid, form),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["processos"] });
      toast.success("Relatório enviado e coordenação notificada!");
      navigate({ to: "/dashboard/aluno" });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <AppShell roles={["aluno"]}>
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </AppShell>
    );
  }

  if (!processo) {
    return (
      <AppShell roles={["aluno"]}>
        <div className="px-6 lg:px-10 py-10 max-w-3xl mx-auto">
          <Card className="p-12 text-center">
            <p className="text-sm text-muted-foreground">Processo de estágio não encontrado.</p>
            <Button className="mt-4" onClick={() => navigate({ to: "/dashboard/aluno" })}>
              Voltar ao Meu Estágio
            </Button>
          </Card>
        </div>
      </AppShell>
    );
  }

  const ultimoContrato =
    processo.contrato && processo.contrato.length > 0
      ? processo.contrato[processo.contrato.length - 1]
      : null;
  const contratoAprovado = ultimoContrato?.status === "aprovado";

  const ultimoRelatorio =
    processo.relatorio && processo.relatorio.length > 0
      ? processo.relatorio[processo.relatorio.length - 1]
      : null;
  const podeEnviar =
    contratoAprovado &&
    processo.status !== "concluido" &&
    processo.status !== "cancelado" &&
    (!ultimoRelatorio || ultimoRelatorio.status === "reprovado");

  const motivoReprovacao =
    ultimoRelatorio?.status === "reprovado" ? ultimaJustificativa(ultimoRelatorio) : undefined;

  return (
    <AppShell roles={["aluno"]}>
      <div className="px-6 lg:px-10 py-8 lg:py-12 max-w-3xl mx-auto">
        <Link
          to="/dashboard/aluno"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
        >
          <ArrowLeft className="h-4 w-4" /> Voltar ao Meu Estágio
        </Link>

        <header className="mb-8 pb-6 border-b">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-gold-strong">
            {processo.nome_empresa}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-primary mt-1">
            {ultimoRelatorio?.status === "reprovado"
              ? "Reenviar Relatório de Estágio"
              : "Relatório de Estágio"}
          </h1>
          <p className="text-sm text-muted-foreground mt-1.5">
            Preencha as informações sobre suas atividades para avaliação de{" "}
            <span className="font-medium text-foreground/85">
              {processo.coordenacao?.nome || "sua Coordenação de curso"}
            </span>
            .
          </p>
        </header>

        {!podeEnviar ? (
          <Card className="p-8 sm:p-10 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              {ultimoRelatorio?.status === "aprovado" || processo.status === "concluido" ? (
                <CheckCircle2 className="h-6 w-6 text-primary" />
              ) : (
                <Clock className="h-6 w-6 text-muted-foreground" />
              )}
            </div>
            <h2 className="font-display text-lg font-semibold">
              {!contratoAprovado
                ? "Contrato ainda não aprovado"
                : ultimoRelatorio?.status === "aprovado" || processo.status === "concluido"
                  ? "Relatório já aprovado"
                  : "Relatório em avaliação"}
            </h2>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              {!contratoAprovado
                ? "O envio do relatório fica disponível assim que o contrato (TCE) for aprovado pela Secretaria."
                : ultimoRelatorio?.status === "aprovado" || processo.status === "concluido"
                  ? "Seu relatório de estágio já foi aprovado pela Coordenação e não há pendências."
                  : "Você já possui um relatório aguardando avaliação da Coordenação."}
            </p>
            <div className="pt-3 flex justify-center gap-3">
              {ultimoRelatorio && (
                <Button variant="outline" asChild>
                  <Link
                    to="/dashboard/aluno/relatorio/$processoId/$relatorioId"
                    params={{
                      processoId: String(processo.id),
                      relatorioId: String(ultimoRelatorio.id),
                    }}
                  >
                    Ver relatório enviado
                  </Link>
                </Button>
              )}
              <Button onClick={() => navigate({ to: "/dashboard/aluno" })}>
                Voltar ao Meu Estágio
              </Button>
            </div>
          </Card>
        ) : (
          <div className="space-y-6">
            {ultimoRelatorio?.status === "reprovado" && (
              <section
                aria-label="Ajustes solicitados pela Coordenação"
                className="rounded-lg border border-destructive/30 bg-destructive/5 p-5"
              >
                <div className="flex gap-3">
                  <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
                  <div className="space-y-1 text-sm">
                    <p className="font-medium text-foreground">
                      Relatório anterior reprovado — revise antes de reenviar
                    </p>
                    {motivoReprovacao && (
                      <p className="text-foreground/85">
                        <span className="font-medium">Motivo: </span>
                        {motivoReprovacao}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground pt-0.5">
                      Suas respostas anteriores foram carregadas abaixo para facilitar os ajustes.
                    </p>
                  </div>
                </div>
              </section>
            )}

            <Card className="p-6 sm:p-8">
              <RelatorioForm
                key={ultimoRelatorio?.id ?? "novo"}
                isPending={enviarRelatorio.isPending}
                initialValues={
                  ultimoRelatorio?.status === "reprovado" ? ultimoRelatorio.form : undefined
                }
                onCancel={() => navigate({ to: "/dashboard/aluno" })}
                onSubmit={(form) => enviarRelatorio.mutate(form)}
              />
            </Card>
          </div>
        )}
      </div>
    </AppShell>
  );
}
