import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideWrench, lucideTruck, lucideBanknote, lucideHandshake, lucideCalendarClock } from '@ng-icons/lucide';
import { BrnDialogRef, injectBrnDialogContext } from '@spartan-ng/brain/dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDatePickerImports } from '@spartan-ng/helm/date-picker';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { ManutencaoService } from '../../../core/services/veiculos/manutencao-service';
import { ManutencaoParceladaService } from '../../../core/services/veiculos/manutencao-parcelada-service';
import { NegocioService } from '../../../core/services/negocio-service';
import { SafraService } from '../../../core/services/safra/safra-service';
import { ToastService } from '../../../core/services/toast-service';
import { IEquipamento } from '../../../shared/interfaces/IEquipamento';
import { IFornecedor } from '../../../shared/interfaces/IFornecedor';
import { TipoManutencao } from '../../../shared/interfaces/IManutencao';
import { INegocio } from '../../../shared/interfaces/INegocio';
import { ISafra } from '../../../shared/interfaces/ISafras';
import { IProjeto } from '../../../shared/interfaces/IProjeto';
import { IVeiculo } from '../../../shared/interfaces/IVeiculos';
import { FornecedorService } from '../../../core/services/equipamento/fornecedor-service';
import { ManutencaoEquipamentoService } from '../../../core/services/equipamento/manutencao-equipamento-service';
import { ProjetoService } from '../../../core/services/projeto/projeto-service';

type TipoAtivo = 'VEICULO' | 'EQUIPAMENTO';
type Vinculo = 'NEGOCIO' | 'SAFRA' | 'PROJETO';
type ModoPagamento = 'A_VISTA' | 'PARCELADO' | 'FORNECEDOR';

const MAX_PARCELAS = 60;

interface NovaManutencaoContext {
  fazendaId: number;
  tipoAtivoInicial: TipoAtivo;
  ativoIdInicial: number | null;
  veiculos: IVeiculo[];
  equipamentos: IEquipamento[];
}

@Component({
  selector: 'app-nova-manutencao',
  imports: [
    ReactiveFormsModule,
    HlmDialogImports,
    HlmButtonImports,
    HlmInputImports,
    HlmLabelImports,
    HlmDatePickerImports,
    HlmSelectImports,
    HlmTextareaImports,
    NgIcon,
  ],
  providers: [provideIcons({ lucideWrench, lucideTruck, lucideBanknote, lucideHandshake, lucideCalendarClock })],
  styleUrl: './nova-manutencao.css',
  templateUrl: './nova-manutencao.html',
})
export class NovaManutencao implements OnInit {
  private dialogRef = inject(BrnDialogRef);
  context = injectBrnDialogContext<NovaManutencaoContext>();
  private fb = inject(FormBuilder);
  private manutencaoService = inject(ManutencaoService);
  private manutencaoEquipamentoService = inject(ManutencaoEquipamentoService);
  private manutencaoParceladaService = inject(ManutencaoParceladaService);
  private fornecedorService = inject(FornecedorService);
  private negocioService = inject(NegocioService);
  private safraService = inject(SafraService);
  private projetoService = inject(ProjetoService);
  private toastService = inject(ToastService);

  salvando = signal(false);
  maxDate = new Date();

  tipoAtivo = signal<TipoAtivo>(this.context.tipoAtivoInicial);
  // "Todos" na tela de manutenção chega como 0: tratado como sem seleção
  ativoId = signal<number | null>(this.context.ativoIdInicial || null);

  modoPagamento = signal<ModoPagamento>('A_VISTA');
  fornecedores = signal<IFornecedor[]>([]);
  fornecedorId = signal<number | null>(null);
  numeroParcelas = signal<number>(1);

  vinculo = signal<Vinculo>('NEGOCIO');
  negocios = signal<INegocio[]>([]);
  safras = signal<ISafra[]>([]);
  projetos = signal<IProjeto[]>([]);
  negocioSelecionado = signal<number | null>(null);
  safraSelecionada = signal<number | null>(null);
  projetoSelecionado = signal<number | null>(null);

  valorRaw = signal<number | null>(null);
  kmAtualRaw = signal<number | null>(null);

  tipoOptions: { value: TipoManutencao; label: string }[] = [
    { value: 'PREVENTIVA', label: 'Preventiva' },
    { value: 'CORRETIVA', label: 'Corretiva' },
    { value: 'REVISAO', label: 'Revisão' },
    { value: 'TROCA_OLEO', label: 'Troca de Óleo' },
    { value: 'PNEUS', label: 'Pneus' },
    { value: 'OUTRA', label: 'Outra' },
  ];
  tipoSelecionado = signal<TipoManutencao>('PREVENTIVA');

  // Parcelado exige 2+ parcelas; com fornecedor, 1 parcela = pagamento único
  minParcelas = computed(() => (this.modoPagamento() === 'PARCELADO' ? 2 : 1));

  fornecedorSelecionado = computed(() => this.fornecedores().find((f) => f.id === this.fornecedorId()) ?? null);

  diaVencimentoFornecedor = computed(() =>
    this.modoPagamento() === 'FORNECEDOR' ? (this.fornecedorSelecionado()?.diaVencimento ?? null) : null,
  );

  usaDiaDoFornecedor = computed(() => this.diaVencimentoFornecedor() != null);

  fornecedorSemDia = computed(
    () =>
      this.modoPagamento() === 'FORNECEDOR' &&
      this.fornecedorSelecionado() != null &&
      this.diaVencimentoFornecedor() == null,
  );

  // Pede a data da 1ª parcela quando não há dia de fornecedor para usar
  exigeDataVencimento = computed(() => this.modoPagamento() === 'PARCELADO' || this.fornecedorSemDia());

  // Mesma regra do backend: próxima ocorrência do dia (hoje, se hoje for o dia)
  proximoVencimento = computed(() => {
    const dia = this.diaVencimentoFornecedor();
    if (dia == null) return null;
    const hoje = new Date();
    const mes = hoje.getDate() <= dia ? hoje.getMonth() : hoje.getMonth() + 1;
    return new Date(hoje.getFullYear(), mes, dia);
  });

  valorParcela = computed(() => {
    const total = this.valorRaw();
    const n = this.numeroParcelas();
    if (!total || !n) return 0;
    return total / n;
  });

  itemToStringTipo = (value: TipoManutencao | null | undefined) =>
    this.tipoOptions.find((o) => o.value === value)?.label ?? '';

  itemToStringAtivo = (id: number | null | undefined) => {
    const lista = this.tipoAtivo() === 'VEICULO' ? this.context.veiculos : this.context.equipamentos;
    return lista.find((item) => item.id === id)?.nome ?? '';
  };

  itemToStringFornecedor = (id: number | null | undefined) =>
    this.fornecedores().find((f) => f.id === id)?.nome ?? '';

  itemToStringNegocio = (value: number | null | undefined) =>
    this.negocios().find((n) => n.id === value)?.nome ?? '';

  itemToStringSafra = (value: number | null | undefined) =>
    this.safras().find((s) => s.id === value)?.nome ?? '';

  itemToStringProjeto = (value: number | null | undefined) =>
    this.projetos().find((p) => p.id === value)?.nome ?? '';

  // data: só à vista | primeiraDataVencimento: parcelado, ou fornecedor sem dia cadastrado
  form = this.fb.group({
    descricao: [''],
    data: [new Date() as Date | null],
    primeiraDataVencimento: [new Date() as Date | null],
    observacao: [''],
  });

  ngOnInit(): void {
    const fazendaId = this.context.fazendaId;

    this.fornecedorService.listarPorFazenda(fazendaId).subscribe({
      next: (res) => this.fornecedores.set(res),
      error: () => this.toastService.showError('Erro', 'Não foi possível carregar os fornecedores'),
    });

    this.negocioService.listarTodosPorFazenda(fazendaId).subscribe({
      next: (negocios) => this.negocios.set(negocios),
    });

    this.safraService.buscarSafrasPorFazenda(fazendaId).subscribe({
      next: (safras) => this.safras.set(safras.content),
    });

    this.projetoService.listarTodosPorFazenda(fazendaId).subscribe({
      next: (projetos) => this.projetos.set(projetos),
    });
  }

  onTipoAtivoChange(tipo: TipoAtivo): void {
    this.tipoAtivo.set(tipo);
    this.ativoId.set(null);
  }

  onAtivoIdChange(value: number | null | undefined): void {
    this.ativoId.set(value ?? null);
  }

  onTipoChange(value: TipoManutencao | null | undefined): void {
    if (value) this.tipoSelecionado.set(value);
  }

  onModoPagamentoChange(modo: ModoPagamento): void {
    this.modoPagamento.set(modo);
    if (modo !== 'FORNECEDOR') this.fornecedorId.set(null);
    if (modo === 'PARCELADO') this.numeroParcelas.set(Math.max(this.numeroParcelas(), 2));
  }

  onFornecedorIdChange(value: number | null | undefined): void {
    this.fornecedorId.set(value ?? null);
  }

  onNumeroParcelasInput(valor: string): void {
    const n = Number(valor.replace(/\D/g, ''));
    this.numeroParcelas.set(isNaN(n) ? 0 : Math.min(n, MAX_PARCELAS));
  }

  onNumeroParcelasBlur(): void {
    this.numeroParcelas.set(Math.max(this.numeroParcelas(), this.minParcelas()));
  }

  onVinculoChange(vinculo: Vinculo): void {
    this.vinculo.set(vinculo);
    this.negocioSelecionado.set(null);
    this.safraSelecionada.set(null);
    this.projetoSelecionado.set(null);
  }

  onNegocioChange(id: number | null | undefined): void {
    this.negocioSelecionado.set(id ?? null);
  }

  onSafraChange(id: number | null | undefined): void {
    this.safraSelecionada.set(id ?? null);
  }

  onProjetoChange(id: number | null | undefined): void {
    this.projetoSelecionado.set(id ?? null);
  }

  onValorInput(valor: string): void {
    const n = Number(valor.replace(/\D/g, '')) / 100;
    this.valorRaw.set(isNaN(n) ? null : n);
  }

  onKmAtualInput(valor: string): void {
    const n = Number(valor.replace(/\D/g, ''));
    this.kmAtualRaw.set(valor === '' || isNaN(n) ? null : n);
  }

  formatarMoedaDisplay(valor: number | null): string {
    if (valor == null) return '';
    return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  formatarKmDisplay(valor: number | null): string {
    if (valor == null) return '';
    return valor.toLocaleString('pt-BR');
  }

  formatarData(data: Date | null): string {
    return data ? data.toLocaleDateString('pt-BR') : '';
  }

  cancelar(): void {
    this.dialogRef.close(false);
  }

  salvar(): void {
    if (this.ativoId() == null) {
      this.toastService.showError('Erro', `Selecione o ${this.tipoAtivo() === 'VEICULO' ? 'veículo' : 'equipamento'}`);
      return;
    }

    const valor = this.valorRaw();
    if (!valor || valor <= 0) {
      this.toastService.showError('Erro', 'Informe o valor da manutenção');
      return;
    }

    const modo = this.modoPagamento();

    if (modo === 'FORNECEDOR' && this.fornecedorId() == null) {
      this.toastService.showError('Erro', 'Selecione o fornecedor');
      return;
    }

    const vinculo = this.vinculo();
    const negocioId = vinculo === 'NEGOCIO' ? this.negocioSelecionado() : null;
    const safraId = vinculo === 'SAFRA' ? this.safraSelecionada() : null;
    const projetoId = vinculo === 'PROJETO' ? this.projetoSelecionado() : null;

    if (!negocioId && !safraId && !projetoId) {
      this.toastService.showError('Erro', 'Selecione um negócio, uma safra ou um projeto');
      return;
    }

    if (modo === 'A_VISTA') {
      this.salvarAVista(valor, negocioId, safraId, projetoId);
    } else {
      this.salvarParcelado(valor, negocioId, safraId, projetoId);
    }
  }

  private salvarAVista(valor: number, negocioId: number | null, safraId: number | null, projetoId: number | null): void {
    const data = this.form.value.data;
    if (!data) {
      this.toastService.showError('Erro', 'Informe a data da manutenção');
      return;
    }

    this.salvando.set(true);

    const base = {
      tipo: this.tipoSelecionado(),
      descricao: this.form.value.descricao || undefined,
      data: this.formatarDataIso(data),
      valor,
      observacao: this.form.value.observacao || undefined,
      fazendaId: this.context.fazendaId,
      negocioId: negocioId ?? undefined,
      safraId: safraId ?? undefined,
      projetoId: projetoId ?? undefined,
      formaPagamento: 'A_VISTA' as const,
    };

    const sucesso = () => this.finalizarComSucesso('Manutenção registrada com sucesso!');
    const erro = () => this.finalizarComErro('Não foi possível salvar a manutenção');

    if (this.tipoAtivo() === 'VEICULO') {
      this.manutencaoService
        .salvar({ ...base, veiculoId: this.ativoId()!, kmAtual: this.kmAtualRaw() ?? undefined })
        .subscribe({ next: sucesso, error: erro });
    } else {
      this.manutencaoEquipamentoService
        .salvar({ ...base, equipamentoId: this.ativoId()! })
        .subscribe({ next: sucesso, error: erro });
    }
  }

  private salvarParcelado(valor: number, negocioId: number | null, safraId: number | null, projetoId: number | null): void {
    const n = this.numeroParcelas();
    if (n < this.minParcelas()) {
      this.toastService.showError(
        'Erro',
        this.modoPagamento() === 'PARCELADO' ? 'O parcelamento exige ao menos 2 parcelas' : 'Informe o número de parcelas',
      );
      return;
    }

    // Com dia de vencimento do fornecedor, o backend calcula as datas
    let primeiraDataVencimento: string | undefined;
    if (this.exigeDataVencimento()) {
      const data = this.form.value.primeiraDataVencimento;
      if (!data) {
        this.toastService.showError('Erro', 'Informe o vencimento da 1ª parcela');
        return;
      }
      primeiraDataVencimento = this.formatarDataIso(data);
    }

    this.salvando.set(true);

    const request = {
      fazendaId: this.context.fazendaId,
      veiculoId: this.tipoAtivo() === 'VEICULO' ? this.ativoId()! : undefined,
      equipamentoId: this.tipoAtivo() === 'EQUIPAMENTO' ? this.ativoId()! : undefined,
      tipo: this.tipoSelecionado(),
      descricao: this.form.value.descricao || undefined,
      kmAtual: this.tipoAtivo() === 'VEICULO' ? (this.kmAtualRaw() ?? undefined) : undefined,
      observacao: this.form.value.observacao || undefined,
      fornecedorId: this.modoPagamento() === 'FORNECEDOR' ? this.fornecedorId()! : undefined,
      negocioId: negocioId ?? undefined,
      safraId: safraId ?? undefined,
      projetoId: projetoId ?? undefined,
      primeiraDataVencimento,
      valoresParcelas: this.calcularValoresParcelas(valor, n),
    };

    this.manutencaoParceladaService.salvar(request).subscribe({
      next: () => this.finalizarComSucesso('Manutenção registrada com sucesso!'),
      error: () => this.finalizarComErro('Não foi possível salvar a manutenção'),
    });
  }

  private finalizarComSucesso(mensagem: string): void {
    this.toastService.showSuccess('Sucesso', mensagem);
    this.salvando.set(false);
    this.dialogRef.close(true);
  }

  private finalizarComErro(mensagem: string): void {
    this.salvando.set(false);
    this.toastService.showError('Erro', mensagem);
  }

  // Data local (toISOString converte para UTC e pode virar o dia seguinte à noite)
  private formatarDataIso(data: Date): string {
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const dia = String(data.getDate()).padStart(2, '0');
    return `${data.getFullYear()}-${mes}-${dia}`;
  }

  private calcularValoresParcelas(total: number, n: number): number[] {
    const valorBase = Math.floor((total / n) * 100) / 100;
    const valores = new Array(n).fill(valorBase);
    const somaBase = valorBase * n;
    const resto = Math.round((total - somaBase) * 100) / 100;
    valores[n - 1] = Math.round((valores[n - 1] + resto) * 100) / 100;
    return valores;
  }
}