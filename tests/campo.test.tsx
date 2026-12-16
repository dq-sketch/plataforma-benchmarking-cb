import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import Campo from '../src/components/Campo';
import { estatisticaDaAmostra, base2026 } from '../src/data/base';
import { indicadorPorId } from '../src/data/indicadores';
import type { IndicadorId } from '../src/data/tipos';

const AVISO = 'Confira o valor: ele está fora do que o Confina Brasil observou.';

/** Campo controlado, como no uso real. */
function Controlado({ id, grupo = 'machos', inicial = '' }: { id: IndicadorId; grupo?: 'machos' | 'custos'; inicial?: string }) {
  const [valor, setValor] = useState(inicial);
  return (
    <Campo
      indicador={indicadorPorId(id)}
      estatistica={estatisticaDaAmostra(base2026, grupo, id)}
      valor={valor}
      aoMudar={setValor}
    />
  );
}

describe('Campo', () => {
  it('liga o rótulo (nome e unidade) ao campo e mostra a ajuda', () => {
    render(<Controlado id="gmd" />);
    const campo = screen.getByLabelText(/Ganho médio diário \(GMD\)/);
    expect(campo.tagName).toBe('INPUT');
    expect(screen.getByText(/kg\/cab\.\/dia/)).toBeInTheDocument();
    expect(screen.getByText(indicadorPorId('gmd').ajuda)).toBeInTheDocument();
    expect(campo).toHaveAccessibleDescription(expect.stringContaining(indicadorPorId('gmd').ajuda));
  });

  it('é um campo decimal de celular, sem preenchimento automático', () => {
    render(<Controlado id="gmd" />);
    const campo = screen.getByRole('textbox');
    expect(campo).toHaveAttribute('inputmode', 'decimal');
    expect(campo).toHaveAttribute('autocomplete', 'off');
    expect(campo).toHaveAttribute('enterkeyhint', 'next');
  });

  it('mostra o valor recebido e chama aoMudar com o texto digitado', async () => {
    const aoMudar = vi.fn();
    render(<Campo indicador={indicadorPorId('gmd')} estatistica={null} valor="1,6" aoMudar={aoMudar} />);
    const campo = screen.getByRole('textbox');
    expect(campo).toHaveValue('1,6');
    await userEvent.setup().type(campo, '5');
    expect(aoMudar).toHaveBeenCalledWith('1,65');
  });

  it('vazio não mostra mensagem nenhuma', () => {
    render(<Controlado id="gmd" />);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByText(/Entendi/)).toBeNull();
    expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-invalid');
  });

  it('"abc" mostra o erro "Digite um número." e marca o campo como inválido', async () => {
    render(<Controlado id="gmd" />);
    const campo = screen.getByRole('textbox');
    await userEvent.setup().type(campo, 'abc');
    const erro = screen.getByRole('alert');
    expect(erro).toHaveTextContent('Digite um número.');
    expect(campo).toHaveAttribute('aria-invalid', 'true');
    expect(campo).toHaveAccessibleDescription(expect.stringContaining('Digite um número.'));
    expect(screen.queryByText(/Entendi/)).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('"14,44" é aceito: sem erro nem aviso, só o eco "Entendi: 14,44"', async () => {
    render(<Controlado id="diaria" grupo="custos" />);
    await userEvent.setup().type(screen.getByRole('textbox'), '14,44');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByText('Entendi: 14,44')).toBeInTheDocument();
    expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-invalid');
  });

  it('o eco mostra como o número foi lido ("1.234,5" vira 1234,5; "1,250" vira 1,25)', async () => {
    render(<Controlado id="custo_arroba" grupo="custos" />);
    const campo = screen.getByRole('textbox');
    const user = userEvent.setup();
    await user.type(campo, '1.234,5');
    expect(screen.getByText('Entendi: 1234,5')).toBeInTheDocument();
    await user.clear(campo);
    await user.type(campo, '1,250');
    expect(screen.getByText('Entendi: 1,25')).toBeInTheDocument();
  });

  describe('dica para um ponto seguido de exatamente três dígitos ("1.250")', () => {
    async function digitar(texto: string) {
      render(<Controlado id="custo_arroba" grupo="custos" />);
      await userEvent.setup().type(screen.getByRole('textbox'), texto);
    }

    it('"1.250" é lido como 1,25 e o eco sugere digitar 1250', async () => {
      await digitar('1.250');
      expect(
        screen.getByText('Entendi: 1,25. Se você quis dizer 1.250, digite 1250.'),
      ).toBeInTheDocument();
    });

    it('"12.500" recebe a mesma dica, com o valor realmente lido', async () => {
      await digitar('12.500');
      expect(
        screen.getByText('Entendi: 12,5. Se você quis dizer 12.500, digite 12500.'),
      ).toBeInTheDocument();
    });

    it.each([['1.25'], ['1,250'], ['1.234,5'], ['14,44'], ['1.2500']])('"%s" não recebe a dica', async (texto) => {
      await digitar(texto);
      expect(screen.getByText(/^Entendi:/)).toBeInTheDocument();
      expect(screen.queryByText(/Se você quis dizer/)).toBeNull();
    });

    it('a dica não aparece quando o valor é inválido', async () => {
      render(<Controlado id="custo_arroba" grupo="custos" />);
      await userEvent.setup().type(screen.getByRole('textbox'), '0.000');
      expect(screen.queryByText(/Se você quis dizer/)).toBeNull();
    });
  });

  it('o eco não é um alerta nem uma região "status"', async () => {
    render(<Controlado id="gmd" />);
    await userEvent.setup().type(screen.getByRole('textbox'), '1,6');
    const eco = screen.getByText('Entendi: 1,6');
    expect(eco.closest('[role]')).toBeNull();
  });

  it('"2,5" em GMD de machos mostra o aviso exato (status), sem erro', async () => {
    render(<Controlado id="gmd" />);
    await userEvent.setup().type(screen.getByRole('textbox'), '2,5');
    expect(screen.getByRole('status')).toHaveTextContent(AVISO);
    expect(screen.getByRole('status').textContent).toBe(AVISO);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-invalid');
    expect(screen.getByText('Entendi: 2,5')).toBeInTheDocument();
  });

  it('não mostra números da amostra (os resultados ficam para a etapa 3)', () => {
    render(<Controlado id="gmd" />);
    expect(screen.queryByText(/1,3/)).toBeNull();
    expect(screen.queryByText(/2,2/)).toBeNull();
    expect(screen.queryByText(/mediana|média|mínimo|máximo/i)).toBeNull();
  });

  it('dois campos do mesmo indicador têm ids diferentes', () => {
    render(
      <>
        <Controlado id="gmd" />
        <Controlado id="gmd" />
      </>,
    );
    const [a, b] = screen.getAllByRole('textbox');
    expect(a.id).not.toBe('');
    expect(a.id).not.toBe(b.id);
  });

  it('a área de mensagens reservada existe em todos os estados (a estrutura não muda ao digitar)', async () => {
    render(<Controlado id="gmd" />);
    const campo = screen.getByRole('textbox');
    const user = userEvent.setup();
    const estrutura = () => {
      const bloco = campo.parentElement as HTMLElement;
      return {
        filhos: bloco.children.length,
        reserva: bloco.children[1].className,
        pai: bloco.className,
      };
    };
    const vazio = estrutura();
    expect(vazio.filhos).toBe(2);
    expect(vazio.reserva).toMatch(/min-h-/);
    await user.type(campo, '1,6'); // eco
    expect(estrutura()).toEqual(vazio);
    await user.clear(campo);
    await user.type(campo, '2,5'); // eco + aviso
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(estrutura()).toEqual(vazio);
    await user.clear(campo);
    await user.type(campo, 'abc'); // erro
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(estrutura()).toEqual(vazio);
    await user.clear(campo);
    expect(estrutura()).toEqual(vazio);
  });

  it('a unidade não quebra no meio', () => {
    render(<Controlado id="cms" />);
    expect(screen.getByText('(kg MS/cab./dia)')).toHaveClass('whitespace-nowrap');
  });
});
