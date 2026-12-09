import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CustosFixosTab } from './custos-fixos-tab';

describe('CustosFixosTab', () => {
  let component: CustosFixosTab;
  let fixture: ComponentFixture<CustosFixosTab>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CustosFixosTab],
    }).compileComponents();

    fixture = TestBed.createComponent(CustosFixosTab);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
