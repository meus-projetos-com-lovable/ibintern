import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Loader2, Plus, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { FormRelatorio } from "@/lib/api/types";
import {
  formatarValorCampoRelatorio,
  validarChaveExtraRelatorio,
  validarTextoSeguroRelatorio,
} from "@/lib/estagio";

const MAX_CAMPOS_EXTRAS = 20;
const LIMITE_CARACTERES = 5000;

interface ExtraItem {
  chave: string;
  valor: string;
}

function textoInicial(valor: string | boolean | undefined): string {
  return typeof valor === "string" ? valor : "";
}

function extrasIniciais(extras?: Record<string, string>): ExtraItem[] {
  if (!extras) return [];
  return Object.entries(extras).map(([chave, valor]) => ({ chave, valor }));
}

export function RelatorioForm({
  isPending,
  initialValues,
  onCancel,
  onSubmit,
}: {
  isPending: boolean;
  initialValues?: FormRelatorio | null;
  onCancel: () => void;
  onSubmit: (form: FormRelatorio) => void;
}) {
  const [atividades, setAtividades] = useState(() => textoInicial(initialValues?.atividades));
  const [percepcaoEvolucao, setPercepcaoEvolucao] = useState(() =>
    textoInicial(initialValues?.percepcao_evolucao),
  );
  const [qualidadeOrientacao, setQualidadeOrientacao] = useState(() =>
    textoInicial(initialValues?.qualidade_orientacao),
  );
  const [bolsa, setBolsa] = useState(() => Boolean(initialValues?.bolsa));
  const [extras, setExtras] = useState<ExtraItem[]>(() => extrasIniciais(initialValues?.extras));

  function adicionarExtra() {
    if (extras.length >= MAX_CAMPOS_EXTRAS) {
      toast.error(`Você pode adicionar no máximo ${MAX_CAMPOS_EXTRAS} campos extras.`);
      return;
    }
    setExtras((prev) => [...prev, { chave: "", valor: "" }]);
  }

  function atualizarExtra(idx: number, campo: "chave" | "valor", novoValor: string) {
    setExtras((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [campo]: novoValor } : item)),
    );
  }

  function removerExtra(idx: number) {
    setExtras((prev) => prev.filter((_, i) => i !== idx));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const camposTexto: [string, string][] = [
      ["Atividades desenvolvidas", atividades],
      ["Percepção de evolução", percepcaoEvolucao],
      ["Qualidade da orientação", qualidadeOrientacao],
    ];

    for (const [rotulo, valor] of camposTexto) {
      const erro = validarTextoSeguroRelatorio(valor);
      if (erro) {
        toast.error(`${rotulo}: ${erro}`);
        return;
      }
    }

    const extrasDict: Record<string, string> = {};
    for (const item of extras) {
      const chaveTrim = item.chave.trim();
      const valorTrim = item.valor;
      if (!chaveTrim && !valorTrim.trim()) continue;

      const erroChave = validarChaveExtraRelatorio(chaveTrim);
      if (erroChave) {
        toast.error(`Campo extra "${chaveTrim || "(sem nome)"}": ${erroChave}`);
        return;
      }
      if (Object.prototype.hasOwnProperty.call(extrasDict, chaveTrim)) {
        toast.error(`O campo extra "${chaveTrim}" está duplicado.`);
        return;
      }
      const erroValor = validarTextoSeguroRelatorio(valorTrim);
      if (erroValor) {
        toast.error(`Campo extra "${chaveTrim}": ${erroValor}`);
        return;
      }
      extrasDict[chaveTrim] = valorTrim.trim();
    }

    const payload: FormRelatorio = {
      atividades: atividades.trim(),
      percepcao_evolucao: percepcaoEvolucao.trim(),
      qualidade_orientacao: qualidadeOrientacao.trim(),
      bolsa,
      ...(Object.keys(extrasDict).length > 0 ? { extras: extrasDict } : {}),
    };

    onSubmit(payload);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <Label htmlFor="relatorio-atividades" className="text-base font-medium">
            Atividades desenvolvidas
          </Label>
          <span className="text-xs text-muted-foreground tabular-nums">
            {atividades.length}/{LIMITE_CARACTERES}
          </span>
        </div>
        <p className="text-sm text-muted-foreground">
          Descreva as entregas, rotinas e responsabilidades técnicas realizadas durante o período.
        </p>
        <Textarea
          id="relatorio-atividades"
          rows={6}
          maxLength={LIMITE_CARACTERES}
          className="leading-relaxed resize-y"
          placeholder="Ex.: Participei do desenvolvimento e manutenção de serviços internos, elaboração de relatórios técnicos e acompanhamento de indicadores..."
          value={atividades}
          onChange={(e) => setAtividades(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <Label htmlFor="relatorio-evolucao" className="text-base font-medium">
            Percepção de evolução profissional e acadêmica
          </Label>
          <span className="text-xs text-muted-foreground tabular-nums">
            {percepcaoEvolucao.length}/{LIMITE_CARACTERES}
          </span>
        </div>
        <p className="text-sm text-muted-foreground">
          Relate o que aprendeu na prática e como a experiência se conectou com as disciplinas do
          curso.
        </p>
        <Textarea
          id="relatorio-evolucao"
          rows={5}
          maxLength={LIMITE_CARACTERES}
          className="leading-relaxed resize-y"
          placeholder="Ex.: Pude aplicar conceitos vistos em sala de aula, desenvolver autonomia na resolução de problemas e aprimorar a comunicação com a equipe..."
          value={percepcaoEvolucao}
          onChange={(e) => setPercepcaoEvolucao(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <Label htmlFor="relatorio-orientacao" className="text-base font-medium">
            Qualidade da orientação recebida na empresa
          </Label>
          <span className="text-xs text-muted-foreground tabular-nums">
            {qualidadeOrientacao.length}/{LIMITE_CARACTERES}
          </span>
        </div>
        <p className="text-sm text-muted-foreground">
          Avalie o acompanhamento, feedbacks e suporte oferecidos pelo seu supervisor direto.
        </p>
        <Textarea
          id="relatorio-orientacao"
          rows={4}
          maxLength={LIMITE_CARACTERES}
          className="leading-relaxed resize-y"
          placeholder="Ex.: Realizamos reuniões semanais de alinhamento, com revisões frequentes das entregas e orientação clara sobre os próximos passos..."
          value={qualidadeOrientacao}
          onChange={(e) => setQualidadeOrientacao(e.target.value)}
        />
      </div>

      <div className="flex items-center justify-between gap-4 rounded-lg border bg-muted/20 px-5 py-4">
        <div className="space-y-0.5">
          <Label htmlFor="relatorio-bolsa" className="text-base font-medium cursor-pointer">
            Recebe bolsa-auxílio?
          </Label>
          <p className="text-sm text-muted-foreground">
            Indique se o estágio possui bolsa ou contraprestação remunerada.
          </p>
        </div>
        <Switch id="relatorio-bolsa" checked={bolsa} onCheckedChange={setBolsa} />
      </div>

      {/* Campos extras opcionais */}
      <div className="space-y-4 border-t pt-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-base font-medium">Informações complementares (opcional)</p>
            <p className="text-sm text-muted-foreground">
              Adicione itens específicos caso queira registrar detalhes como{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">ferramentas</code> ou{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">area_atuacao</code>.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5 self-start sm:self-auto shrink-0"
            onClick={adicionarExtra}
            disabled={extras.length >= MAX_CAMPOS_EXTRAS}
          >
            <Plus className="h-3.5 w-3.5" /> Adicionar campo
          </Button>
        </div>

        {extras.length > 0 && (
          <div className="space-y-2.5 pt-1">
            <div className="hidden sm:grid sm:grid-cols-[200px_1fr_40px] gap-2.5 px-1 text-xs font-medium text-muted-foreground">
              <span>Campo</span>
              <span>Conteúdo</span>
              <span />
            </div>
            {extras.map((extra, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-[200px_1fr_auto] gap-2.5 items-start"
              >
                <Input
                  aria-label={`Nome do campo extra ${idx + 1}`}
                  value={extra.chave}
                  onChange={(e) => atualizarExtra(idx, "chave", e.target.value)}
                />
                <Input
                  aria-label={`Valor do campo extra ${idx + 1}`}
                  value={extra.valor}
                  onChange={(e) => atualizarExtra(idx, "valor", e.target.value)}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground hover:text-destructive"
                  onClick={() => removerExtra(idx)}
                  aria-label={`Remover campo extra ${idx + 1}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3 border-t pt-6">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isPending}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isPending} className="gap-2">
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          Enviar relatório
        </Button>
      </div>
    </form>
  );
}

const ROTULOS_CAMPOS_PADRAO: { chave: keyof Omit<FormRelatorio, "extras">; rotulo: string }[] = [
  { chave: "atividades", rotulo: "Atividades desenvolvidas" },
  { chave: "percepcao_evolucao", rotulo: "Percepção de evolução" },
  { chave: "qualidade_orientacao", rotulo: "Qualidade da orientação" },
  { chave: "bolsa", rotulo: "Recebe bolsa-auxílio" },
];

function formatarRotuloExtra(chave: string): string {
  return chave.replace(/_/g, " ").replace(/\b\w/g, (letra) => letra.toUpperCase());
}

export function RelatorioFormView({ form }: { form?: FormRelatorio | null }) {
  if (!form || Object.keys(form).length === 0) {
    return (
      <div className="p-8 text-center text-sm text-muted-foreground">
        Nenhum dado de formulário registrado para este relatório.
      </div>
    );
  }

  const extrasEntries = Object.entries(form.extras ?? {});

  return (
    <div className="divide-y divide-border/60">
      {ROTULOS_CAMPOS_PADRAO.map(({ chave, rotulo }) => (
        <div key={chave} className="p-5 space-y-1.5">
          <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {rotulo}
          </dt>
          <dd className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
            {formatarValorCampoRelatorio(form[chave])}
          </dd>
        </div>
      ))}

      {extrasEntries.length > 0 && (
        <div className="p-5 space-y-3 bg-muted/15">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Informações adicionais
          </p>
          <dl className="grid gap-3 sm:grid-cols-2">
            {extrasEntries.map(([chave, valor]) => (
              <div key={chave} className="rounded-md border bg-card p-3">
                <dt className="text-xs font-medium text-muted-foreground">
                  {formatarRotuloExtra(chave)}
                </dt>
                <dd className="mt-1 text-sm text-foreground whitespace-pre-wrap break-words">
                  {valor}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}
