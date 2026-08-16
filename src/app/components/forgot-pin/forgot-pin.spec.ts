import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ForgotPin } from './forgot-pin';

describe('ForgotPin', () => {
  let component: ForgotPin;
  let fixture: ComponentFixture<ForgotPin>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ForgotPin]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ForgotPin);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
