import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NovoCustoFixo } from './novo-custo-fixo';

describe('NovoCustoFixo', () => {
  let component: NovoCustoFixo;
  let fixture: ComponentFixture<NovoCustoFixo>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NovoCustoFixo],
    }).compileComponents();

    fixture = TestBed.createComponent(NovoCustoFixo);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
