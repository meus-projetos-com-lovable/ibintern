import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { DialogFooter } from "@/components/ui/dialog";
import { Loader2, Plus, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { FormRelatorio } from "@/lib/api/types";
import {
  formatarValorCampoRelatorio,
  validarChaveExtraRelatorio,
  validarTextoSeguroRelatorio,
} from "@/lib/estagio";

const MAX_CAMPOS_EXTRAS = 20;

interface ExtraItem {
  chave: string;
  valor: string;
}

export function RelatorioForm({
  isPending,
  onCancel,
  onSubmit,
}: {
  isPending: boolean;
  onCancel: () => void;
  onSubmit: (form: FormRelatorio) => void;
}) {
  const [atividades, setAtividades] = useState("");
  const [percepcaoEvolucao, setPercepcaoEvolucao] = useState("");
  const [qualidadeOrientacao, setQualidadeOrientacao] = useState("");
  const [bolsa, setBolsa] = useState(false);
  const [extras, setExtras] = useState<ExtraItem[]>([]);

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
    <form onSubmit={handleSubmit} className="space-y-4 py-2">
      <div>
        <Label htmlFor="relatorio-atividades">Atividades desenvolvidas</Label>
        <Textarea
          id="relatorio-atividades"
          className="mt-1.5"
          rows={4}
          placeholder="Descreva as principais atividades técnicas realizadas durante o período..."
          value={atividades}
          onChange={(e) => setAtividades(e.target.value)}
        />
      </div>

      <div>
        <Label htmlFor="relatorio-evolucao">Percepção de evolução profissional e acadêmica</Label>
        <Textarea
          id="relatorio-evolucao"
          className="mt-1.5"
          rows={3}
          placeholder="Relate o que aprendeu e como o estágio contribuiu para sua formação..."
          value={percepcaoEvolucao}
          onChange={(e) => setPercepcaoEvolucao(e.target.value)}
        />
      </div>

      <div>
        <Label htmlFor="relatorio-orientacao">Qualidade da orientação recebida na empresa</Label>
        <Textarea
          id="relatorio-orientacao"
          className="mt-1.5"
          rows={2}
          placeholder="Avalie o acompanhamento e suporte do seu supervisor..."
          value={qualidadeOrientacao}
          onChange={(e) => setQualidadeOrientacao(e.target.value)}
        />
      </div>

      <div className="flex items-center justify-between rounded-md border bg-muted/20 px-4 py-3">
        <div>
          <Label htmlFor="relatorio-bolsa" className="text-sm font-medium">
            Recebe bolsa-auxílio?
          </Label>
          <p className="text-xs text-muted-foreground mt-0.5">
            Indique se o estágio possui bolsa ou contraprestação remunerada.
          </p>
        </div>
        <Switch id="relatorio-bolsa" checked={bolsa} onCheckedChange={setBolsa} />
      </div>

      {/* Campos extras opcionais */}
      <div className="space-y-2.5 border-t pt-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">Informações adicionais (opcional)</p>
            <p className="text-xs text-muted-foreground">
              Use identificadores simples (letras, números e underscore, ex.:{" "}
              <code>ferramentas</code>).
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={adicionarExtra}
            disabled={extras.length >= MAX_CAMPOS_EXTRAS}
          >
            <Plus className="h-3.5 w-3.5" /> Campo extra
          </Button>
        </div>

        {extras.map((extra, idx) => (
          <div
            key={idx}
            className="grid grid-cols-1 sm:grid-cols-[180px_1fr_auto] gap-2 items-start"
          >
            <Input
              placeholder="nome_do_campo"
              aria-label={`Nome do campo extra ${idx + 1}`}
              value={extra.chave}
              onChange={(e) => atualizarExtra(idx, "chave", e.target.value)}
            />
            <Input
              placeholder="Valor em texto"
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

      <DialogFooter className="pt-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isPending}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isPending} className="gap-2">
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          Enviar relatório
        </Button>
      </DialogFooter>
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
