import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { UtilService } from './util-service';
import { CustoFixoRequest, ICustoFixo } from '../../shared/interfaces/ICustoFixo';
import { PageResponse } from '../../shared/interfaces/IPage';

@Service()
export class CustoFixoService {
  private http = inject(HttpClient);
  private utilService = inject(UtilService);

  salvar(request: CustoFixoRequest): Observable<ICustoFixo> {
    return this.http
      .post<ICustoFixo>(`${this.utilService.getUrlBase()}/custo-fixo`, request)
      .pipe(catchError(this.utilService.errorHandler));
  }

  atualizar(id: number, request: CustoFixoRequest): Observable<ICustoFixo> {
    return this.http
      .put<ICustoFixo>(`${this.utilService.getUrlBase()}/custo-fixo/${id}`, request)
      .pipe(catchError(this.utilService.errorHandler));
  }

  alterarStatus(id: number, ativo: boolean): Observable<ICustoFixo> {
    return this.http
      .patch<ICustoFixo>(`${this.utilService.getUrlBase()}/custo-fixo/${id}/status?ativo=${ativo}`, {})
      .pipe(catchError(this.utilService.errorHandler));
  }

  listarPorFazenda(
    fazendaId: number,
    pagina: number,
    tamanho: number,
    ativo?: boolean | null,
  ): Observable<PageResponse<ICustoFixo>> {
    let params = `page=${pagina}&size=${tamanho}`;
    if (ativo !== null && ativo !== undefined) params += `&ativo=${ativo}`;

    return this.http
      .get<PageResponse<ICustoFixo>>(`${this.utilService.getUrlBase()}/custo-fixo/fazenda/${fazendaId}?${params}`)
      .pipe(catchError(this.utilService.errorHandler));
  }
}