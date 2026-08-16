import { ViewChild, ElementRef, AfterViewInit, HostListener, Component } from '@angular/core';
import { Bookmark } from '../../interface/bookmark';
import { BookmarkCategory } from '../../interface/bookmark-category';
import { BookmarksService } from '../../core/bookmarks-service';
import { NgxSpinnerService } from 'ngx-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-bookmarks',
  standalone: false,
  templateUrl: './bookmarks.html',
  styleUrl: './bookmarks.scss',
})
export class Bookmarks implements AfterViewInit {
  // Category
  categories: BookmarkCategory[] = [];
  selectedCategory = 'all';
  categoryPopup = false;
  editingCategoryId: string | null = null;
  categoryName = '';
  categoryColor = '#2563eb';
  colors = [
    '#2563eb',
    '#7c3aed',
    '#ef4444',
    '#f97316',
    '#eab308',
    '#22c55e',
    '#14b8a6',
    '#06b6d4',
    '#3b82f6',
    '#6366f1',
    '#ec4899',
    '#64748b',
  ];
  // Bookmarks
  bookmarks: Bookmark[] = [];
  filteredBookmarks: Bookmark[] = [];
  searchText = '';
  editingBookmarkId: string | null = null;
  bookmarkUrl = '';
  bookmarkWebsite = '';
  bookmarkTitle = '';
  bookmarkDescription = '';
  bookmarkImage = '';
  bookmarkFavicon = '';
  bookmarkCategoryId = '';
  bookmarkPopup = false;
  @ViewChild('categoryList')
  categoryList!: ElementRef<HTMLElement>;
  showLeftArrow = false;
  showRightArrow = false;

  constructor(
    private bookmarksService: BookmarksService,
    private spinner: NgxSpinnerService,
    private snackBar: MatSnackBar,
  ) {}

  async ngOnInit() {
    await this.loadCategories();
    await this.loadBookmarks();
  }

  ngAfterViewInit(): void {
    setTimeout(() => this.checkCategoryScroll());
  }

  // CATEGORY
  async loadCategories() {
    this.spinner.show();
    try {
      this.categories = await this.bookmarksService.getCategories();
      setTimeout(() => this.checkCategoryScroll());
    } catch (error) {
      console.error(error);
      this.showToast('Unable to load categories.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  checkCategoryScroll() {
    if (!this.categoryList) return;
    const element = this.categoryList.nativeElement;
    this.showLeftArrow = element.scrollLeft > 0;
    this.showRightArrow = element.scrollLeft < element.scrollWidth - element.clientWidth - 2;
  }

  scrollCategories(direction: 'left' | 'right') {
    const element = this.categoryList.nativeElement;
    element.scrollBy({
      left: direction === 'right' ? 250 : -250,
      behavior: 'smooth',
    });
    setTimeout(() => this.checkCategoryScroll(), 350);
  }

  openCategoryPopup(category?: BookmarkCategory) {
    this.categoryPopup = true;

    if (category) {
      this.editingCategoryId = category.id!;
      this.categoryName = category.name;
      this.categoryColor = category.color;
    } else {
      this.editingCategoryId = null;
      this.categoryName = '';
      this.categoryColor = '#2563eb';
    }
  }

  closeCategoryPopup() {
    this.categoryPopup = false;
    this.editingCategoryId = null;
    this.categoryName = '';
    this.categoryColor = '#2563eb';
  }

  async createCategory() {
    if (!this.categoryName.trim()) {
      alert('Please enter a category name.');
      return;
    }
    const exists = this.categories.find(
      (x) =>
        x.name.toLowerCase() === this.categoryName.trim().toLowerCase() &&
        x.id !== this.editingCategoryId,
    );
    if (exists) {
      this.showToast('Category already exists.', 'error');
      return;
    }
    try {
      this.spinner.show();
      if (this.editingCategoryId) {
        await this.bookmarksService.updateCategory(this.editingCategoryId, {
          name: this.categoryName.trim(),
          color: this.categoryColor,
        });
        this.showToast('Category updated successfully.');
      } else {
        await this.bookmarksService.createCategory(this.categoryName.trim(), this.categoryColor);
        this.showToast('Category created successfully.');
      }
      this.closeCategoryPopup();
      await this.loadCategories();
    } catch (error) {
      console.error(error);
      this.showToast('Unable to save category.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  async deleteCategory(category: BookmarkCategory) {
    if (!confirm(`Delete "${category.name}"?`)) {
      return;
    }
    try {
      this.spinner.show();
      await this.bookmarksService.deleteCategory(category.id!);
      if (this.selectedCategory === category.id) {
        this.selectedCategory = 'all';
      }
      await this.loadCategories();
      await this.loadBookmarks();
      this.showToast('Category deleted successfully.');
    } catch (error) {
      console.error(error);
      this.showToast('Unable to delete category.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  selectCategory(categoryId: string) {
    this.selectedCategory = categoryId;
    this.filterBookmarks();
  }

  // BOOKMARKS
  async loadBookmarks() {
    this.spinner.show();
    try {
      this.bookmarks = await this.bookmarksService.getBookmarks();
      this.filterBookmarks();
    } catch (error) {
      console.error(error);
      this.showToast('Unable to load bookmarks.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  async saveBookmark() {
    if (!this.bookmarkUrl.trim()) {
      this.showToast('Please enter a website URL.', 'error');
      return;
    }
    try {
      new URL(this.bookmarkUrl);
    } catch {
      this.showToast('Please enter a valid URL.', 'error');
      return;
    }
    const duplicate = this.bookmarks.find(
      (x) =>
        x.url.toLowerCase() === this.bookmarkUrl.toLowerCase() && x.id !== this.editingBookmarkId,
    );
    if (duplicate) {
      this.showToast('This bookmark already exists.', 'error');
      return;
    }
    const category = this.categories.find((x) => x.id === this.bookmarkCategoryId);
    const existing = this.bookmarks.find((b) => b.id === this.editingBookmarkId);
    const bookmark: Bookmark = {
      userId: existing?.userId ?? '',
      url: this.bookmarkUrl.trim(),
      website: this.bookmarkWebsite,
      title: this.bookmarkTitle.trim() || this.bookmarkWebsite,
      description: this.bookmarkDescription.trim(),
      image: this.bookmarkImage.trim(),
      favicon: this.bookmarkFavicon,
      categoryId: this.bookmarkCategoryId || '',
      categoryName: category?.name || 'Uncategorised',
    };
    try {
      this.spinner.show();
      if (this.editingBookmarkId) {
        await this.bookmarksService.updateBookmark(this.editingBookmarkId, bookmark);
      } else {
        await this.bookmarksService.createBookmark(bookmark);
      }
      this.closeBookmarkPopup();
      await this.loadBookmarks();
    } catch (error) {
      console.error(error);
      this.showToast('Unable to save bookmark.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  editBookmark(bookmark: Bookmark) {
    this.editingBookmarkId = bookmark.id!;

    this.bookmarkUrl = bookmark.url;
    this.bookmarkWebsite = bookmark.website;
    this.bookmarkTitle = bookmark.title;
    this.bookmarkDescription = bookmark.description;
    this.bookmarkImage = bookmark.image;
    this.bookmarkFavicon = bookmark.favicon;
    this.bookmarkCategoryId = bookmark.categoryId;

    window.scrollTo({
      top: document.body.scrollHeight,
      behavior: 'smooth',
    });
  }

  async deleteBookmark(bookmark: Bookmark) {
    if (!confirm(`Delete "${bookmark.title}"?`)) {
      return;
    }
    try {
      this.spinner.show();
      await this.bookmarksService.deleteBookmark(bookmark.id!);
      await this.loadBookmarks();
    } catch (error) {
      console.error(error);
      this.showToast('Unable to delete bookmark.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  resetBookmarkForm() {
    this.editingBookmarkId = null;

    this.bookmarkUrl = '';
    this.bookmarkWebsite = '';
    this.bookmarkTitle = '';
    this.bookmarkDescription = '';
    this.bookmarkImage = '';
    this.bookmarkFavicon = '';
    this.bookmarkCategoryId = '';
  }

  // SEARCH
  filterBookmarks() {
    const search = this.searchText.toLowerCase().trim();

    this.filteredBookmarks = this.bookmarks.filter((bookmark) => {
      const matchesSearch =
        (bookmark.title || '').toLowerCase().includes(search) ||
        (bookmark.website || '').toLowerCase().includes(search) ||
        (bookmark.description || '').toLowerCase().includes(search);

      let matchesCategory = true;
      if (this.selectedCategory === 'uncategorised') {
        matchesCategory = !bookmark.categoryId;
      } else if (this.selectedCategory !== 'all') {
        matchesCategory = bookmark.categoryId === this.selectedCategory;
      }

      return matchesSearch && matchesCategory;
    });
  }

  // URL
  onUrlChange() {
    if (!this.bookmarkUrl.trim()) {
      this.bookmarkWebsite = '';
      this.bookmarkFavicon = '';
      return;
    }

    try {
      let url = this.bookmarkUrl.trim();

      if (!url.startsWith('http://') && !url.startsWith('https://')) {
        url = 'https://' + url;
        this.bookmarkUrl = url;
      }

      const website = new URL(url);

      this.bookmarkWebsite = website.hostname.replace('www.', '');

      this.bookmarkFavicon = `https://www.google.com/s2/favicons?domain=${website.hostname}&sz=64`;
    } catch {
      this.bookmarkWebsite = '';
      this.bookmarkFavicon = '';
    }
  }

  // COPY
  async copyUrl(url: string) {
    await navigator.clipboard.writeText(url);
    this.showToast('URL copied to clipboard.');
  }

  @HostListener('window:resize')
  onResize() {
    this.checkCategoryScroll();
  }

  getCategoryCount(categoryId: string): number {
    return this.bookmarks.filter((bookmark) => bookmark.categoryId === categoryId).length;
  }

  getCategoryColor(categoryId: string): string {
    if (!categoryId) {
      return '#64748b';
    }
    return this.categories.find((category) => category.id === categoryId)?.color ?? '#64748b';
  }

  getUncategorisedCount(): number {
    return this.bookmarks.filter((bookmark) => !bookmark.categoryId).length;
  }

  openBookmarkPopup(bookmark?: Bookmark) {
    this.bookmarkPopup = true;

    if (bookmark) {
      this.editBookmark(bookmark);
    } else {
      this.resetBookmarkForm();
    }
  }

  closeBookmarkPopup() {
    this.bookmarkPopup = false;
    this.resetBookmarkForm();
  }

  showToast(message: string, type: 'success' | 'error' = 'success') {
    this.snackBar.open(message, 'Close', {
      duration: 3000,
      horizontalPosition: 'right',
      verticalPosition: 'top',
      panelClass: [type === 'success' ? 'success-snackbar' : 'error-snackbar'],
    });
  }
}
