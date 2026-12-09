import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePencil, lucidePlus, lucidePower, lucidePowerOff } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogService } from '@spartan-ng/helm/dialog';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmPaginationImports } from '@spartan-ng/helm/pagination';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { ToastService } from '../../../core/services/toast-service';
import { ICustoFixo } from '../../../shared/interfaces/ICustoFixo';
import { ConfirmDialog } from '../../../shared/confirm-dialog/confirm-dialog';
import { NovoCustoFixo } from '../novo-custo-fixo/novo-custo-fixo';
import { CustoFixoService } from '../../../core/services/custo-fixo';

type FiltroStatus = 'TODOS' | 'ATIVO' | 'INATIVO';

@Component({
  selector: 'app-custos-fixos-tab',
  imports: [
    CommonModule,
    HlmTableImports,
    HlmPaginationImports,
    HlmButtonImports,
    HlmSelectImports,
    HlmLabelImports,
    NgIcon,
  ],
  providers: [provideIcons({ lucidePencil, lucidePlus, lucidePower, lucidePowerOff })],
  styleUrl: './custos-fixos-tab.css',
  templateUrl: './custos-fixos-tab.html',
})
export class CustosFixosTab {
  fazendaId = input.required<number>();

  private custoFixoService = inject(CustoFixoService);
  private dialogService = inject(HlmDialogService);
  private toastService = inject(ToastService);

  custos = signal<ICustoFixo[]>([]);
  paginaAtual = signal(0);
  totalPaginas = signal(0);
  carregando = signal(false);

  statusFiltro = signal<FiltroStatus>('ATIVO');

  statusFiltroOptions: { value: FiltroStatus; label: string }[] = [
    { value: 'ATIVO', label: 'Ativos' },
    { value: 'INATIVO', label: 'Inativos' },
    { value: 'TODOS', label: 'Todos' },
  ];

  itemToStringStatusFiltro = (value: FiltroStatus | null | undefined) =>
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

  constructor() {
    effect(() => {
      this.fazendaId();
      untracked(() => {
        this.paginaAtual.set(0);
        this.carregar();
      });
    });
  }

  carregar(): void {
    const filtro = this.statusFiltro();
    const ativo = filtro === 'TODOS' ? null : filtro === 'ATIVO';

    this.carregando.set(true);
    this.custoFixoService.listarPorFazenda(this.fazendaId(), this.paginaAtual(), 10, ativo).subscribe({
      next: (res) => {
        this.custos.set(res.content);
        this.totalPaginas.set(res.totalPages);
        this.carregando.set(false);
      },
      error: () => {
        this.carregando.set(false);
        this.toastService.showError('Erro', 'Não foi possível carregar os custos fixos');
      },
    });
  }

  onStatusFiltroChange(valor: FiltroStatus | null | undefined): void {
    this.statusFiltro.set(valor ?? 'TODOS');
    this.paginaAtual.set(0);
    this.carregar();
  }

  irPara(pagina: number): void {
    if (pagina < 0 || pagina > this.totalPaginas() - 1) return;
    this.paginaAtual.set(pagina);
    this.carregar();
  }

  abrirNovo(): void {
    const dialogRef = this.dialogService.open(NovoCustoFixo, {
      context: { fazendaId: this.fazendaId() },
      contentClass: 'sm:!max-w-[750px], sm:!min-w-[500px]',
    });

    dialogRef.closed$.subscribe((salvo) => {
      if (salvo) this.carregar();
    });
  }

  editar(custo: ICustoFixo): void {
    const dialogRef = this.dialogService.open(NovoCustoFixo, {
      context: { fazendaId: this.fazendaId(), custoFixo: custo },
      contentClass: 'sm:!max-w-[750px], sm:!min-w-[500px]',
    });

    dialogRef.closed$.subscribe((salvo) => {
      if (salvo) this.carregar();
    });
  }

  alternarStatus(custo: ICustoFixo): void {
    if (!custo.ativo) {
      this.alterarStatus(custo, true);
      return;
    }

    const dialogRef = this.dialogService.open(ConfirmDialog, {
      context: {
        titulo: 'Desativar custo fixo',
        mensagem: `Desativar "${custo.nome}"? Novas contas deixarão de ser geradas. As contas já geradas continuam em Contas Pendentes.`,
        textoConfirmar: 'Desativar',
      },
      contentClass: 'sm:!max-w-[420px]',
    });

    dialogRef.closed$.subscribe((confirmado) => {
      if (confirmado) this.alterarStatus(custo, false);
    });
  }

  private alterarStatus(custo: ICustoFixo, ativo: boolean): void {
    this.custoFixoService.alterarStatus(custo.id, ativo).subscribe({
      next: () => {
        this.toastService.showSuccess('Sucesso', ativo ? 'Custo fixo reativado!' : 'Custo fixo desativado!');
        this.carregar();
      },
      error: () => {
        this.toastService.showError('Erro', 'Não foi possível alterar o status do custo fixo');
      },
    });
  }

  vinculo(custo: ICustoFixo): string {
    return custo.negocioNome ?? custo.safraNome ?? custo.projetoNome ?? '-';
  }

  formatarValor(valor: number): string {
    return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }
}