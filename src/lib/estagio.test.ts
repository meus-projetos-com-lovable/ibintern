import { describe, expect, it } from "vitest";
import type { Aluno, NestedContrato, NestedRelatorio, Processo } from "@/lib/api/types";
import {
  formatarData,
  formatarValorCampoRelatorio,
  precisaDeAcao,
  proximoPasso,
  situacaoDoAluno,
  validarAvaliacaoRelatorio,
  validarChaveExtraRelatorio,
  validarTextoSeguroRelatorio,
} from "@/lib/estagio";

function processo(parcial: Partial<Processo> = {}): Processo {
  return {
    id: 1,
    nome_empresa: "Empresa X",
    status: "aberto",
    matricula_aluno: "2026001",
    matricula_secretaria: "sec01",
    matricula_coordenacao: "coord01",
    ...parcial,
  } as Processo;
}

function contrato(parcial: Partial<NestedContrato> = {}): NestedContrato {
  return {
    id: 10,
    nome_empresa: "Empresa X",
    data_upload: "2026-11-01",
    status: "pendente",
    conflito_grade: false,
    historico: [],
    ...parcial,
  } as NestedContrato;
}

function relatorio(parcial: Partial<NestedRelatorio> = {}): NestedRelatorio {
  return {
    id: 20,
    data_upload: "2026-11-15",
    status: "analise_coord",
    fora_do_prazo: false,
    form: {
      atividades: "Desenvolvimento backend",
      percepcao_evolucao: "Ótima evolução",
      qualidade_orientacao: "Excelente",
      bolsa: true,
    },
    historico: [],
    ...parcial,
  } as NestedRelatorio;
}

describe("proximoPasso", () => {
  it("pede o contrato quando ainda não há nenhum", () => {
    const passo = proximoPasso(processo(), null, null);
    expect(passo.tom).toBe("acao");
    expect(passo.acao).toBe("contrato");
  });

  it("indica espera enquanto a Secretaria analisa o contrato", () => {
    const passo = proximoPasso(processo(), contrato({ status: "analise_sec" }), null);
    expect(passo.tom).toBe("aguardando");
    expect(passo.acao).toBeUndefined();
  });

  it("mostra o motivo quando o contrato é reprovado e permite reenviar", () => {
    const reprovado = contrato({
      status: "reprovado",
      historico: [
        {
          id: 1,
          veredito: "reprovado",
          observacoes: "",
          justificativa: "Falta a apólice de seguro",
          data_avaliacao: "2026-11-02",
          avaliador_nome: "Secretaria",
        },
      ],
    } as Partial<NestedContrato>);
    const passo = proximoPasso(processo({ status: "reprovado" }), reprovado, null);
    expect(passo.tom).toBe("problema");
    expect(passo.motivo).toBe("Falta a apólice de seguro");
    expect(passo.acao).toBe("contrato");
  });

  it("pede o relatório depois que o contrato é aprovado", () => {
    const passo = proximoPasso(
      processo({ status: "em_andamento" }),
      contrato({ status: "aprovado" }),
      null,
    );
    expect(passo.acao).toBe("relatorio");
  });

  it("permite reenviar o relatório reprovado", () => {
    const passo = proximoPasso(
      processo({ status: "em_andamento" }),
      contrato({ status: "aprovado" }),
      relatorio({ status: "reprovado" }),
    );
    expect(passo.tom).toBe("problema");
    expect(passo.acao).toBe("relatorio");
  });

  it("informa que não há pendências quando o estágio é concluído", () => {
    const passo = proximoPasso(
      processo({ status: "concluido" }),
      contrato({ status: "aprovado" }),
      relatorio({ status: "aprovado" }),
    );
    expect(passo.tom).toBe("concluido");
    expect(passo.acao).toBeUndefined();
  });
});

describe("precisaDeAcao", () => {
  it("secretaria: contrato pendente precisa de ação", () => {
    expect(
      precisaDeAcao(processo({ contrato: contrato({ status: "pendente" }) }), "secretaria"),
    ).toBe(true);
    expect(
      precisaDeAcao(processo({ contrato: contrato({ status: "aprovado" }) }), "secretaria"),
    ).toBe(false);
  });

  it("coordenação: olha apenas o último relatório", () => {
    const p = processo({
      status: "em_andamento",
      relatorios: [
        relatorio({ id: 1, status: "reprovado" }),
        relatorio({ id: 2, status: "analise_coord" }),
      ],
    });
    expect(precisaDeAcao(p, "coordenador")).toBe(true);
    expect(precisaDeAcao(processo({ relatorios: [] }), "coordenador")).toBe(false);
  });

  it("aluno nunca tem itens na caixa de entrada", () => {
    expect(precisaDeAcao(processo({ contrato: contrato() }), "aluno")).toBe(false);
  });
});

describe("situacaoDoAluno", () => {
  it("usa o processo mais recente", () => {
    const aluno = {
      processos: [
        { id: 1, nome_empresa: "A", status: "reprovado" },
        { id: 2, nome_empresa: "B", status: "em_andamento" },
      ],
    } as unknown as Aluno;
    expect(situacaoDoAluno(aluno)).toBe("em_andamento");
  });

  it("indica quando o aluno não tem processo", () => {
    expect(situacaoDoAluno({ processos: [] } as unknown as Aluno)).toBe("sem_processo");
  });
});

describe("formatarData", () => {
  it("formata datas da API no padrão brasileiro sem erro de fuso", () => {
    expect(formatarData("2026-11-30")).toBe("30/11/2026");
  });
});

describe("validação do formulário de relatório (anti-XSS e extras)", () => {
  it("aceita texto técnico legítimo com símbolo '<' e ordinal", () => {
    expect(
      validarTextoSeguroRelatorio("Reduzi a latência média para < 50ms no 3º período."),
    ).toBeNull();
  });

  it("rejeita tags HTML, handlers inline, URIs javascript e texto vazio", () => {
    expect(validarTextoSeguroRelatorio("   ")).toBeTruthy();
    expect(validarTextoSeguroRelatorio("<script>alert(1)</script>")).toBeTruthy();
    expect(validarTextoSeguroRelatorio("<img src=x onerror=alert(1)>")).toBeTruthy();
    expect(validarTextoSeguroRelatorio("javascript:alert(1)")).toBeTruthy();
    expect(validarTextoSeguroRelatorio("Texto com onclick=alert(1) embutido")).toBeTruthy();
    expect(validarTextoSeguroRelatorio("＜script＞alert(1)＜/script＞")).toBeTruthy();
  });

  it("valida chaves de campos extras contra Prototype Pollution e caracteres inválidos", () => {
    expect(validarChaveExtraRelatorio("ferramentas_usadas_2")).toBeNull();
    expect(validarChaveExtraRelatorio("__proto__")).toBeTruthy();
    expect(validarChaveExtraRelatorio("constructor")).toBeTruthy();
    expect(validarChaveExtraRelatorio("prototype")).toBeTruthy();
    expect(validarChaveExtraRelatorio("__dunder")).toBeTruthy();
    expect(validarChaveExtraRelatorio("chave com espaco")).toBeTruthy();
  });

  it("formata campos booleanos e de texto do formulário", () => {
    expect(formatarValorCampoRelatorio(true)).toBe("Sim");
    expect(formatarValorCampoRelatorio(false)).toBe("Não");
    expect(formatarValorCampoRelatorio("Python e Django")).toBe("Python e Django");
    expect(formatarValorCampoRelatorio("")).toBe("—");
  });
});

describe("validação da avaliação de relatório (nota 1 a 10)", () => {
  it("aceita aprovação com qualquer nota inteira de 1 a 10", () => {
    expect(
      validarAvaliacaoRelatorio({ veredito: "aprovado", nota: 1, justificativa: "" }),
    ).toBeNull();
    expect(
      validarAvaliacaoRelatorio({ veredito: "aprovado", nota: 10, justificativa: "" }),
    ).toBeNull();
  });

  it("rejeita nota ausente, decimal ou fora de 1..10", () => {
    expect(
      validarAvaliacaoRelatorio({ veredito: "aprovado", nota: null, justificativa: "" }),
    ).toBeTruthy();
    expect(
      validarAvaliacaoRelatorio({ veredito: "aprovado", nota: 0, justificativa: "" }),
    ).toBeTruthy();
    expect(
      validarAvaliacaoRelatorio({ veredito: "aprovado", nota: 11, justificativa: "" }),
    ).toBeTruthy();
    expect(
      validarAvaliacaoRelatorio({ veredito: "aprovado", nota: 7.5, justificativa: "" }),
    ).toBeTruthy();
  });

  it("exige nota < 5 e justificativa em caso de reprovação", () => {
    expect(
      validarAvaliacaoRelatorio({
        veredito: "reprovado",
        nota: 4,
        justificativa: "Falta detalhar as atividades.",
      }),
    ).toBeNull();
    expect(
      validarAvaliacaoRelatorio({
        veredito: "reprovado",
        nota: 5,
        justificativa: "Falta detalhar as atividades.",
      }),
    ).toBe("Em caso de reprovação, a nota deve ser menor que 5.");
    expect(
      validarAvaliacaoRelatorio({
        veredito: "reprovado",
        nota: 3,
        justificativa: "   ",
      }),
    ).toBe("A justificativa é obrigatória em caso de reprovação.");
  });
});
