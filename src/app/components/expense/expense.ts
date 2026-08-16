import { AfterViewInit, Component, ElementRef, HostListener, ViewChild } from '@angular/core';

@Component({
  selector: 'app-expense',
  standalone: false,
  templateUrl: './expense.html',
  styleUrl: './expense.scss',
})
export class Expense implements AfterViewInit {
  @ViewChild('tabsContainer')
  tabsContainer!: ElementRef<HTMLElement>;

  showLeftArrow = false;

  showRightArrow = false;

  ngAfterViewInit() {
    setTimeout(() => this.checkScroll());
  }

  @HostListener('window:resize')
  onResize() {
    this.checkScroll();
  }

  checkScroll() {
    const el = this.tabsContainer.nativeElement;

    this.showLeftArrow = el.scrollLeft > 0;

    this.showRightArrow = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
  }

  scrollTabs(direction: 'left' | 'right') {
    const el = this.tabsContainer.nativeElement;

    el.scrollBy({
      left: direction === 'left' ? -180 : 180,

      behavior: 'smooth',
    });

    setTimeout(() => this.checkScroll(), 300);
  }
}
