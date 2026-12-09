import { TipoTransacao } from './ITransacao';

export type StatusParcela = 'PENDENTE' | 'BAIXADO';
export type OrigemParcela = 'CONTA' | 'MANUTENCAO' | 'FORNECEDOR';
export type OrigemItemFornecedor = 'MANUTENCAO' | 'CONTA_FORNECEDOR' | 'VEICULO' | 'EQUIPAMENTO';

export interface IParcelaContaPendente {
  id: number;
  numeroParcela: number;
  totalParcelas: number;
  valor: number;
  dataVencimento: string;
  status: StatusParcela;
  dataBaixa: string | null;
  tipo: TipoTransacao;
  contaPendenteId: number;
  descricao: string | null;
  negocioNome: string | null;
  safraNome: string | null;
  projetoNome: string | null;
  origem: OrigemParcela;
  competencia: string | null; // 'YYYY-MM', só nas linhas de fornecedor
  quantidadeItens: number; // itens somados na linha (1 nas demais)
}

export interface ContaPendenteRequest {
  descricao?: string;
  valoresParcelas: number[];
  primeiraDataVencimento: string;
  tipo: TipoTransacao;
  fazendaId: number;
  negocioId?: number;
  safraId?: number;
  observacao?: string;
}

export interface IContaPendente {
  id: number;
  descricao: string | null;
  valorTotal: number;
  numeroParcelas: number;
  tipo: TipoTransacao;
  fazendaId: number;
  negocioId: number | null;
  negocioNome: string | null;
  safraId: number | null;
  safraNome: string | null;
  observacao: string | null;
}

export interface IItemFornecedorPendente {
  origem: OrigemItemFornecedor;
  id: number;
  descricao: string;
  dataVencimento: string;
  valor: number;
  status: StatusParcela;
  dataBaixa: string | null;
}

export interface IBaixaFornecedor {
  itensBaixados: number;
  valorTotal: number;
}