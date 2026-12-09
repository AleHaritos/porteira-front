import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowLeftRight, lucideCalendarClock, lucidePlus } from '@ng-icons/lucide';
import { HlmDialogService } from '@spartan-ng/helm/dialog';
import { ContasPendentesService } from '../../../core/services/contas-pendentes-service';
import { TransacoesService } from '../../../core/services/transacoes-service';
import { ToastService } from '../../../core/services/toast-service';
import { IParcelaContaPendente } from '../../../shared/interfaces/IContaPendente';
import { ITransacao } from '../../../shared/interfaces/ITransacao';
import { TruncarPipe } from '../../../shared/pipes/TruncarPipe';
import { NovaTransacao } from '../nova-transacao/nova-transacao';
import { NovaContaPendente } from '../nova-conta-pendente/nova-conta-pendente';

@Component({
  selector: 'app-lancamento',
  imports: [CommonModule, NgIcon, DatePipe, TruncarPipe],
  providers: [provideIcons({ lucideArrowLeftRight, lucideCalendarClock, lucidePlus })],
  styleUrl: './lancamento.css',
  templateUrl: './lancamento.html',
})
export class Lancamento {
  fazendaId = input.required<number>();

  private dialogService = inject(HlmDialogService);
  private transacoesService = inject(TransacoesService);
  private contasPendentesService = inject(ContasPendentesService);
  private toastService = inject(ToastService);

  ultimasTransacoes = signal<ITransacao[]>([]);
  proximosVencimentos = signal<IParcelaContaPendente[]>([]);
  totalPendentes = signal(0);

  constructor() {
    effect(() => {
      const fazendaId = this.fazendaId();
      untracked(() => {
        this.carregarTransacoes(fazendaId);
        this.carregarPendentes(fazendaId);
      });
    });
  }

  private carregarTransacoes(fazendaId: number): void {
    this.transacoesService.buscarPorFazenda(fazendaId, 0, 5, null, null, null, null, null, null).subscribe({
      next: (res) => this.ultimasTransacoes.set(res.content),
      error: () => this.toastService.showError('Erro', 'Não foi possível carregar as últimas transações'),
    });
  }

  private carregarPendentes(fazendaId: number): void {
    this.contasPendentesService.buscarParcelasPorFazenda(fazendaId, 0, 5, 'PENDENTE', null).subscribe({
      next: (res) => {
        this.proximosVencimentos.set(res.content);
        this.totalPendentes.set(res.totalElements);
      },
      error: () => this.toastService.showError('Erro', 'Não foi possível carregar os próximos vencimentos'),
    });
  }

  abrirNovaTransacao(): void {
    const dialogRef = this.dialogService.open(NovaTransacao, {
      context: { fazendaId: this.fazendaId() },
      contentClass: 'sm:!max-w-[950px], sm:!min-w-[680px]',
    });

    dialogRef.closed$.subscribe((criada) => {
      if (criada) this.carregarTransacoes(this.fazendaId());
    });
  }

  abrirNovaContaPendente(): void {
    const dialogRef = this.dialogService.open(NovaContaPendente, {
      context: { fazendaId: this.fazendaId() },
      contentClass: 'sm:!max-w-[950px], sm:!min-w-[680px]',
    });

    dialogRef.closed$.subscribe((criada) => {
      if (criada) this.carregarPendentes(this.fazendaId());
    });
  }

  vinculo(transacao: ITransacao): string {
    return transacao.negocioNome ?? transacao.safraNome ?? transacao.projetoNome ?? '-';
  }

  valorClasse(tipo: string): string {
    return tipo === 'RECEITA' ? 'lancamento__item-valor--receita' : 'lancamento__item-valor--gasto';
  }

  tipoPendenteLabel(tipo: string): string {
    return tipo === 'RECEITA' ? 'A receber' : 'A pagar';
  }

  formatarValor(valor: number): string {
    return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }
}