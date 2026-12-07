export interface IFornecedor {
  id: number;
  nome: string;
  especialidade?: string;
  diaVencimento?: number | null;
  saldoDevedor: number;
  observacao?: string;
  ativo: boolean;
}

export interface FornecedorRequest {
  nome: string;
  especialidade?: string;
  diaVencimento?: number;
  observacao?: string;
  fazendaId: number;
}