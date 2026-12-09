export interface ICustoFixo {
  id: number;
  nome: string;
  valorMensal: number;
  diaVencimento: number;
  ativo: boolean;
  observacao?: string | null;
  fazendaId: number;
  negocioId?: number | null;
  negocioNome?: string | null;
  safraId?: number | null;
  safraNome?: string | null;
  projetoId?: number | null;
  projetoNome?: string | null;
}

export interface CustoFixoRequest {
  nome: string;
  valorMensal: number;
  diaVencimento: number;
  observacao?: string;
  fazendaId: number;
  negocioId?: number;
  safraId?: number;
  projetoId?: number;
}