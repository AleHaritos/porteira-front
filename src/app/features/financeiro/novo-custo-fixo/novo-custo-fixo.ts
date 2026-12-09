import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { BrnDialogRef, injectBrnDialogContext } from '@spartan-ng/brain/dialog';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';

import { NegocioService } from '../../../core/services/negocio-service';
import { SafraService } from '../../../core/services/safra/safra-service';
import { ProjetoService } from '../../../core/services/projeto/projeto-service';
import { ToastService } from '../../../core/services/toast-service';
import { CustoFixoRequest, ICustoFixo } from '../../../shared/interfaces/ICustoFixo';
import { INegocio } from '../../../shared/interfaces/INegocio';
import { ISafra } from '../../../shared/interfaces/ISafras';
import { IProjeto } from '../../../shared/interfaces/IProjeto';
import { CustoFixoService } from '../../../core/services/custo-fixo';

type Vinculo = 'NENHUM' | 'NEGOCIO' | 'SAFRA' | 'PROJETO';

interface CustoFixoDialogContext {
  fazendaId: number;
  custoFixo?: ICustoFixo;
}

@Component({
  selector: 'app-novo-custo-fixo',
  imports: [
    ReactiveFormsModule,
    HlmDialogImports,
    HlmButtonImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSelectImports,
    HlmTextareaImports,
  ],
  styleUrl: './novo-custo-fixo.css',
  templateUrl: './novo-custo-fixo.html',
})
export class NovoCustoFixo implements OnInit {
  private dialogRef = inject(BrnDialogRef);
  private context = injectBrnDialogContext<CustoFixoDialogContext>();
  private fb = inject(FormBuilder);
  private custoFixoService = inject(CustoFixoService);
  private negocioService = inject(NegocioService);
  private safraService = inject(SafraService);
  private projetoService = inject(ProjetoService);
  private toastService = inject(ToastService);

  readonly DIA_VENCIMENTO_MAX = 28;

  /** Preenchido quando o diálogo é aberto para edição. */
  custoFixo: ICustoFixo | null = this.context.custoFixo ?? null;

  salvando = signal(false);

  vinculo = signal<Vinculo>(this.vinculoInicial());
  negocios = signal<INegocio[]>([]);
  safras = signal<ISafra[]>([]);
  projetos = signal<IProjeto[]>([]);

  negocioSelecionado = signal<number | null>(this.custoFixo?.negocioId ?? null);
  safraSelecionada = signal<number | null>(this.custoFixo?.safraId ?? null);
  projetoSelecionado = signal<number | null>(this.custoFixo?.projetoId ?? null);

  form = this.fb.group({
    nome: [this.custoFixo?.nome ?? '', Validators.required],
    valorMensal: this.fb.control<number | null>(this.custoFixo?.valorMensal ?? null, [
      Validators.required,
      Validators.min(0.01),
    ]),
    diaVencimento: this.fb.control<number | null>(this.custoFixo?.diaVencimento ?? null, [
      Validators.required,
      Validators.min(1),
      Validators.max(this.DIA_VENCIMENTO_MAX),
      Validators.pattern(/^\d+$/),
    ]),
    observacao: [this.custoFixo?.observacao ?? ''],
  });

  itemToStringNegocio = (value: number | null | undefined) =>
    this.negocios().find((n) => n.id === value)?.nome || '';

  itemToStringSafra = (value: number | null | undefined) =>
    this.safras().find((s) => s.id === value)?.nome || '';

  itemToStringProjeto = (value: number | null | undefined) =>
    this.projetos().find((p) => p.id === value)?.nome || '';

  ngOnInit(): void {
    const fazendaId = this.context.fazendaId;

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

  private vinculoInicial(): Vinculo {
    const custo = this.custoFixo;
    if (custo?.negocioId) return 'NEGOCIO';
    if (custo?.safraId) return 'SAFRA';
    if (custo?.projetoId) return 'PROJETO';
    return 'NENHUM';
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

  cancelar(): void {
    this.dialogRef.close(false);
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const vinculo = this.vinculo();
    const negocioId = vinculo === 'NEGOCIO' ? this.negocioSelecionado() : null;
    const safraId = vinculo === 'SAFRA' ? this.safraSelecionada() : null;
    const projetoId = vinculo === 'PROJETO' ? this.projetoSelecionado() : null;

    if (vinculo !== 'NENHUM' && !negocioId && !safraId && !projetoId) {
      this.toastService.showError('Erro', 'Selecione o vínculo ou escolha "Sem vínculo"');
      return;
    }

    const { nome, valorMensal, diaVencimento, observacao } = this.form.value;

    const request: CustoFixoRequest = {
      nome: nome!.trim(),
      valorMensal: valorMensal!,
      diaVencimento: diaVencimento!,
      observacao: observacao || undefined,
      fazendaId: this.context.fazendaId,
      negocioId: negocioId ?? undefined,
      safraId: safraId ?? undefined,
      projetoId: projetoId ?? undefined,
    };

    const chamada$ = this.custoFixo
      ? this.custoFixoService.atualizar(this.custoFixo.id, request)
      : this.custoFixoService.salvar(request);

    this.salvando.set(true);
    chamada$.subscribe({
      next: () => {
        this.toastService.showSuccess(
          'Sucesso',
          this.custoFixo ? 'Custo fixo atualizado com sucesso!' : 'Custo fixo cadastrado com sucesso!',
        );
        this.salvando.set(false);
        this.dialogRef.close(true);
      },
      error: () => {
        this.salvando.set(false);
        this.toastService.showError('Erro', 'Não foi possível salvar o custo fixo');
      },
    });
  }
}