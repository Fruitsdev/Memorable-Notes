import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Bookmarks } from './bookmarks';

describe('Bookmarks', () => {
  let component: Bookmarks;
  let fixture: ComponentFixture<Bookmarks>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [Bookmarks]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Bookmarks);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
