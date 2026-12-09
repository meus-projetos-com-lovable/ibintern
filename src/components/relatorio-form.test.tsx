import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { RelatorioForm } from "./relatorio-form";

beforeAll(() => {
  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

describe("RelatorioForm", () => {
  it("renderiza os campos em layout de página, permite adicionar campo extra e envia o payload", async () => {
    const onSubmit = vi.fn();
    const onCancel = vi.fn();

    render(<RelatorioForm isPending={false} onCancel={onCancel} onSubmit={onSubmit} />);

    await userEvent.type(
      screen.getByLabelText("Atividades desenvolvidas"),
      "Desenvolvimento de APIs REST e testes automatizados.",
    );
    await userEvent.type(
      screen.getByLabelText("Percepção de evolução profissional e acadêmica"),
      "Apliquei arquitetura limpa e boas práticas de engenharia.",
    );
    await userEvent.type(
      screen.getByLabelText("Qualidade da orientação recebida na empresa"),
      "Acompanhamento semanal com feedbacks construtivos.",
    );

    await userEvent.click(screen.getByRole("switch", { name: "Recebe bolsa-auxílio?" }));

    await userEvent.click(screen.getByRole("button", { name: /Adicionar campo/i }));
    await userEvent.type(screen.getByLabelText("Nome do campo extra 1"), "ferramentas");
    await userEvent.type(screen.getByLabelText("Valor do campo extra 1"), "Python, React");

    await userEvent.click(screen.getByRole("button", { name: /Enviar relatório/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      atividades: "Desenvolvimento de APIs REST e testes automatizados.",
      percepcao_evolucao: "Apliquei arquitetura limpa e boas práticas de engenharia.",
      qualidade_orientacao: "Acompanhamento semanal com feedbacks construtivos.",
      bolsa: true,
      extras: { ferramentas: "Python, React" },
    });
  });

  it("pré-preenche os dados anteriores quando recebe initialValues (reenvio)", () => {
    render(
      <RelatorioForm
        isPending={false}
        initialValues={{
          atividades: "Atividades anteriores",
          percepcao_evolucao: "Evolução anterior",
          qualidade_orientacao: "Orientação anterior",
          bolsa: true,
          extras: { area_atuacao: "Backend" },
        }}
        onCancel={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    expect(screen.getByLabelText("Atividades desenvolvidas")).toHaveValue("Atividades anteriores");
    expect(screen.getByLabelText("Percepção de evolução profissional e acadêmica")).toHaveValue(
      "Evolução anterior",
    );
    expect(screen.getByLabelText("Qualidade da orientação recebida na empresa")).toHaveValue(
      "Orientação anterior",
    );
    expect(screen.getByRole("switch", { name: "Recebe bolsa-auxílio?" })).toBeChecked();
    expect(screen.getByLabelText("Nome do campo extra 1")).toHaveValue("area_atuacao");
    expect(screen.getByLabelText("Valor do campo extra 1")).toHaveValue("Backend");
  });
});
