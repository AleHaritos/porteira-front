import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CommonModule, DatePipe } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCheck,
  lucideChevronDown,
  lucideChevronRight,
  lucideTrendingDown,
  lucideTrendingUp,
} from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDatePickerImports } from '@spartan-ng/helm/date-picker';
import { HlmDialogService } from '@spartan-ng/helm/dialog';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmPaginationImports } from '@spartan-ng/helm/pagination';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { Observable } from 'rxjs';
import { TruncarPipe } from '../../../shared/pipes/TruncarPipe';
import { ContasPendentesService } from '../../../core/services/contas-pendentes-service';
import { ManutencaoParceladaService } from '../../../core/services/veiculos/manutencao-parcelada-service';
import { ToastService } from '../../../core/services/toast-service';
import {
  IItemFornecedorPendente,
  IParcelaContaPendente,
  StatusParcela,
} from '../../../shared/interfaces/IContaPendente';
import { TipoTransacao } from '../../../shared/interfaces/ITransacao';
import { ConfirmDialog } from '../../../shared/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-contas-pendentes',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    HlmTableImports,
    HlmPaginationImports,
    HlmButtonImports,
    HlmSelectImports,
    HlmLabelImports,
    HlmDatePickerImports,
    NgIcon,
    DatePipe,
    TruncarPipe,
  ],
  providers: [
    provideIcons({ lucideCheck, lucideChevronDown, lucideChevronRight, lucideTrendingUp, lucideTrendingDown }),
  ],
  styleUrl: './contas-pendentes.css',
  templateUrl: './contas-pendentes.html',
})
export class ContasPendentes implements OnInit {
  private route = inject(ActivatedRoute);
  private contasPendentesService = inject(ContasPendentesService);
  private manutencaoParceladaService = inject(ManutencaoParceladaService);
  private dialogService = inject(HlmDialogService);
  private toastService = inject(ToastService);

  fazendaId = signal<number | null>(null);

  parcelas = signal<IParcelaContaPendente[]>([]);
  paginaAtual = signal(0);
  totalPaginas = signal(0);
  carregando = signal(false);

  // Linhas de fornecedor expansíveis (chave = origem + id + competência + status)
  expandidas = signal<Record<string, boolean>>({});
  itensPorChave = signal<Record<string, IItemFornecedorPendente[]>>({});
  carregandoItens = signal<Record<string, boolean>>({});

  tipoFiltro = signal<TipoTransacao | 'TODOS'>('TODOS');
  statusFiltro = signal<StatusParcela | 'TODOS'>('PENDENTE');

  // Período de vencimento (opcional). Vencimentos são futuros, então o limite é bem alto.
  maxDate = new Date(2100, 0, 1);
  dataInicioControl = new FormControl<Date | null>(null);
  dataFimControl = new FormControl<Date | null>(null);

  tipoFiltroOptions: { value: TipoTransacao | null; label: string }[] = [
    { value: null, label: 'Todos' },
    { value: 'RECEITA', label: 'A Receber' },
    { value: 'GASTO', label: 'A Pagar' },
  ];

  statusFiltroOptions: { value: StatusParcela | null; label: string }[] = [
    { value: null, label: 'Todos' },
    { value: 'PENDENTE', label: 'Pendente' },
    { value: 'BAIXADO', label: 'Baixado' },
  ];

  itemToStringTipoFiltro = (value: TipoTransacao | 'TODOS' | null | undefined) =>
    this.tipoFiltroOptions.find((o) => o.value === value)?.label || 'Todos';

  itemToStringStatusFiltro = (value: StatusParcela | 'TODOS' | null | undefined) =>
    this.statusFiltroOptions.find((o) => o.value === value)?.label || 'Todos';

  paginasVisiveis = computed(() => {
    const atual = this.paginaAtual();
    const total = this.totalPaginas();
    const maxBotoes = 5;

    if (total <= maxBotoes) {
      return Array.from({ length: total }, (_, i) => i);
    }

    let inicio = Math.max(0, atual - Math.floor(maxBotoes / 2));
    let fim = inicio + maxBotoes - 1;

    if (fim > total - 1) {
      fim = total - 1;
      inicio = fim - maxBotoes + 1;
    }

    const paginas: number[] = [];
    for (let i = inicio; i <= fim; i++) paginas.push(i);
    return paginas;
  });

  ngOnInit(): void {
    this.route.parent?.paramMap.subscribe((params) => {
      const id = params.get('id');
      this.fazendaId.set(id ? Number(id) : null);
      this.paginaAtual.set(0);
      this.carregar();
    });
  }

  onTipoFiltroChange(tipo: TipoTransacao | 'TODOS' | null | undefined) {
    this.tipoFiltro.set(tipo ?? 'TODOS');
  }

  onStatusFiltroChange(status: StatusParcela | 'TODOS' | null | undefined) {
    this.statusFiltro.set(status ?? 'TODOS');
  }

  pesquisar() {
    const inicio = this.dataInicioControl.value;
    const fim = this.dataFimControl.value;

    if (inicio && fim && inicio > fim) {
      this.toastService.showError('Erro', 'A data inicial não pode ser maior que a data final');
      return;
    }

    this.paginaAtual.set(0);
    this.carregar();
  }

  limparFiltros() {
    this.tipoFiltro.set('TODOS');
    this.statusFiltro.set('TODOS');
    this.dataInicioControl.setValue(null);
    this.dataFimControl.setValue(null);
    this.paginaAtual.set(0);
    this.carregar();
  }

  private formatarDataIso(data: Date): string {
    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const dia = String(data.getDate()).padStart(2, '0');
    return `${ano}-${mes}-${dia}`;
  }

  carregar() {
    const fazendaId = this.fazendaId();
    if (fazendaId == null) return;

    const status = this.statusFiltro();
    const tipo = this.tipoFiltro();
    const dataInicio = this.dataInicioControl.value;
    const dataFim = this.dataFimControl.value;

    this.carregando.set(true);
    this.contasPendentesService
      .buscarParcelasPorFazenda(
        fazendaId,
        this.paginaAtual(),
        10,
        status === 'TODOS' ? null : status,
        tipo === 'TODOS' ? null : tipo,
        dataInicio ? this.formatarDataIso(dataInicio) : null,
        dataFim ? this.formatarDataIso(dataFim) : null,
      )
      .subscribe({
        next: (res) => {
          this.parcelas.set(res.content);
          this.totalPaginas.set(res.totalPages);
          this.expandidas.set({});
          this.itensPorChave.set({});
          this.carregandoItens.set({});
          this.carregando.set(false);
        },
        error: () => {
          this.carregando.set(false);
          this.toastService.showError('Erro', 'Não foi possível carregar as contas pendentes');
        },
      });
  }

  irPara(pagina: number) {
    if (pagina < 0 || pagina > this.totalPaginas() - 1) return;
    this.paginaAtual.set(pagina);
    this.carregar();
  }

  // ---- linhas de fornecedor ----

  chave(parcela: IParcelaContaPendente): string {
    return `${parcela.origem}-${parcela.id}-${parcela.competencia ?? ''}-${parcela.status}`;
  }

  ehFornecedor(parcela: IParcelaContaPendente): boolean {
    return parcela.origem === 'FORNECEDOR';
  }

  estaExpandida(parcela: IParcelaContaPendente): boolean {
    return !!this.expandidas()[this.chave(parcela)];
  }

  alternarDetalhe(parcela: IParcelaContaPendente) {
    const chave = this.chave(parcela);

    if (this.expandidas()[chave]) {
      this.expandidas.update((atual) => ({ ...atual, [chave]: false }));
      return;
    }

    this.expandidas.update((atual) => ({ ...atual, [chave]: true }));

    const fazendaId = this.fazendaId();
    if (this.itensPorChave()[chave] || fazendaId == null || !parcela.competencia) return;

    this.carregandoItens.update((atual) => ({ ...atual, [chave]: true }));
    this.contasPendentesService
      .buscarItensFornecedor(fazendaId, parcela.id, parcela.competencia, parcela.status as StatusParcela)
      .subscribe({
        next: (itens) => {
          this.itensPorChave.update((atual) => ({ ...atual, [chave]: itens }));
          this.carregandoItens.update((atual) => ({ ...atual, [chave]: false }));
        },
        error: () => {
          this.carregandoItens.update((atual) => ({ ...atual, [chave]: false }));
          this.toastService.showError('Erro', 'Não foi possível carregar os itens do fornecedor');
        },
      });
  }

  origemItemLabel(origem: string): string {
    const labels: Record<string, string> = {
      MANUTENCAO: 'Parcelada',
      CONTA_FORNECEDOR: 'Conta',
      VEICULO: 'Veículo',
      EQUIPAMENTO: 'Equipamento',
    };
    return labels[origem] ?? origem;
  }

  formatarCompetencia(competencia: string | null | undefined): string {
    if (!competencia) return '';
    const [ano, mes] = competencia.split('-');
    return `${mes}/${ano}`;
  }

  // ---- baixa ----

  darBaixa(parcela: IParcelaContaPendente) {
    if (this.ehFornecedor(parcela)) {
      this.darBaixaFornecedor(parcela);
      return;
    }

    const acao = parcela.tipo === 'RECEITA' ? 'recebimento' : 'pagamento';

    const dialogRef = this.dialogService.open(ConfirmDialog, {
      context: {
        titulo: `Confirmar ${acao}`,
        mensagem: `Confirmar o ${acao} da parcela ${parcela.numeroParcela}/${parcela.totalParcelas} de "${parcela.descricao || '-'}" no valor de ${this.formatarValor(parcela.valor)}?`,
        textoConfirmar: 'Confirmar',
      },
      contentClass: 'sm:!max-w-[420px]',
    });

    dialogRef.closed$.subscribe((confirmado) => {
      if (confirmado) {
        // Parcela de manutenção usa a baixa da própria manutenção; as demais, a de conta pendente
        const baixa$: Observable<unknown> =
          parcela.origem === 'MANUTENCAO'
            ? this.manutencaoParceladaService.darBaixa(parcela.id, null)
            : this.contasPendentesService.darBaixa(parcela.id);

        baixa$.subscribe({
          next: () => {
            this.toastService.showSuccess('Sucesso', `Parcela ${parcela.tipo === 'RECEITA' ? 'recebida' : 'paga'} com sucesso!`);
            this.carregar();
          },
          error: () => {
            this.toastService.showError('Erro', 'Não foi possível dar baixa na parcela');
          },
        });
      }
    });
  }

  private darBaixaFornecedor(parcela: IParcelaContaPendente) {
    const fazendaId = this.fazendaId();
    const competencia = parcela.competencia;
    if (fazendaId == null || !competencia) return;

    const quantidade = parcela.quantidadeItens ?? 0;
    const itens = quantidade === 1 ? 'item' : 'itens';

    const dialogRef = this.dialogService.open(ConfirmDialog, {
      context: {
        titulo: 'Confirmar pagamento',
        mensagem: `Confirmar o pagamento de ${quantidade} ${itens} de "${parcela.descricao}" referentes a ${this.formatarCompetencia(competencia)}, no total de ${this.formatarValor(parcela.valor)}?`,
        textoConfirmar: 'Confirmar',
      },
      contentClass: 'sm:!max-w-[420px]',
    });

    dialogRef.closed$.subscribe((confirmado) => {
      if (!confirmado) return;

      this.contasPendentesService.darBaixaFornecedor(fazendaId, parcela.id, competencia).subscribe({
        next: (res) => {
          this.toastService.showSuccess(
            'Sucesso',
            `${res.itensBaixados} ${res.itensBaixados === 1 ? 'item pago' : 'itens pagos'} (${this.formatarValor(res.valorTotal)})`,
          );
          this.carregar();
        },
        error: () => {
          this.toastService.showError('Erro', 'Não foi possível pagar os itens do fornecedor');
        },
      });
    });
  }

  tipoClasse(tipo: string): string {
    return tipo === 'RECEITA' ? 'fazenda-table__badge--receita' : 'fazenda-table__badge--gasto';
  }

  tipoLabel(tipo: string): string {
    return tipo === 'RECEITA' ? 'A Receber' : 'A Pagar';
  }

  statusClasse(status: string): string {
    return status === 'BAIXADO' ? 'contas-pendentes-page__status--baixado' : 'contas-pendentes-page__status--pendente';
  }

  statusLabel(status: string): string {
    return status === 'BAIXADO' ? 'Baixado' : 'Pendente';
  }

  vinculo(parcela: IParcelaContaPendente): string {
    if (this.ehFornecedor(parcela)) return 'Fornecedor';
    return parcela.negocioNome ?? parcela.safraNome ?? parcela.projetoNome ?? '-';
  }

  valorClasse(tipo: string): string {
    return tipo === 'RECEITA' ? 'financeiro-table__valor--receita' : 'financeiro-table__valor--gasto';
  }

  formatarValor(valor: number): string {
    return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }
}