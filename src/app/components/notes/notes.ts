import { Component } from '@angular/core';
import { NotesService } from '../../core/notes-service';
import { Note } from '../../interface/note';
import { NgxSpinnerService } from 'ngx-spinner';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import {
  ClassicEditor,
  Alignment,
  AutoLink,
  BlockQuote,
  Bold,
  CodeBlock,
  Essentials,
  Heading,
  Highlight,
  HorizontalLine,
  Indent,
  Italic,
  Link,
  List,
  Paragraph,
  Strikethrough,
  Table,
  TableToolbar,
  TableProperties,
  TableCellProperties,
  Underline,
  Undo,
  FontColor,
  FontBackgroundColor,
} from 'ckeditor5';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Auth } from '@angular/fire/auth';
import { Firestore, doc, getDoc } from '@angular/fire/firestore';

@Component({
  selector: 'app-notes',
  standalone: false,
  templateUrl: './notes.html',
  styleUrl: './notes.scss',
})
export class Notes {
  items: Note[] = [];
  breadcrumb: Note[] = [];
  popup = false;
  userName = '';
  type: 'folder' | 'note' | null = null;
  name = '';
  content = '';
  currentFolderId: string | null = null;
  editingId: string | null = null;
  selectedNote: Note | null = null;
  public Editor = ClassicEditor;
  public editorConfig = {
    licenseKey: 'GPL',
    plugins: [
      Essentials,
      Paragraph,
      Heading,
      Bold,
      Italic,
      Underline,
      Strikethrough,
      FontColor,
      FontBackgroundColor,
      List,
      Indent,
      Alignment,
      Link,
      AutoLink,
      BlockQuote,
      CodeBlock,
      HorizontalLine,
      Table,
      TableToolbar,
      TableProperties,
      TableCellProperties,
      Undo,
    ],
    toolbar: [
      'undo',
      'redo',
      '|',
      'heading',
      '|',
      'bold',
      'italic',
      'underline',
      'strikethrough',
      '|',
      'fontColor',
      'fontBackgroundColor',
      '|',
      'bulletedList',
      'numberedList',
      '|',
      'outdent',
      'indent',
      '|',
      'alignment',
      '|',
      'blockQuote',
      'codeBlock',
      '|',
      'insertTable',
      '|',
      'horizontalLine',
      '|',
      'link',
    ],
    table: {
      contentToolbar: [
        'tableColumn',
        'tableRow',
        'mergeTableCells',
        'tableProperties',
        'tableCellProperties',
      ],
    },
  };

  constructor(
    private notesService: NotesService,
    private spinner: NgxSpinnerService,
    private sanitizer: DomSanitizer,
    private snackBar: MatSnackBar,
    private auth: Auth,
    private firestore: Firestore,
  ) {}

  ngOnInit() {
    this.loadCurrentUser();
    this.loadItems();
  }

  async loadCurrentUser() {
    const user = this.auth.currentUser;
    if (!user) return;
    const ref = doc(this.firestore, 'users', user.uid);
    const snapshot = await getDoc(ref);
    if (snapshot.exists()) {
      const data: any = snapshot.data();
      this.userName = data.name;
    } else {
      this.userName = user.email ?? 'User';
    }
  }

  async loadItems() {
    this.spinner.show();
    try {
      this.items = await this.notesService.getItems(this.currentFolderId);
    } catch (e) {
      console.error(e);
      this.showToast('Unable to load notes.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  async buildBreadcrumb(folderId: string | null) {
    this.breadcrumb = [];
    while (folderId) {
      const folder = await this.notesService.getItem(folderId);
      if (!folder) {
        break;
      }
      this.breadcrumb.unshift(folder);
      folderId = folder.parentId;
    }
  }

  createNote() {
    this.popup = true;
    this.editingId = null;
    this.type = null;
    this.name = '';
    this.content = '';
  }

  async save() {
    if (!this.type) {
      this.showToast('Please select what you want to create.', 'error');
      return;
    }
    if (!this.name.trim()) {
      this.showToast(
        this.type === 'folder' ? 'Please enter a folder name.' : 'Please enter a note title.',
        'error',
      );
      return;
    }
    try {
      this.spinner.show();
      if (this.editingId) {
        await this.notesService.updateItem(this.editingId, {
          name: this.name,
          content: this.content,
          type: this.type,
        });
        if (this.selectedNote?.id === this.editingId) {
          this.selectedNote = {
            ...this.selectedNote,
            name: this.name,
            content: this.content,
            type: this.type,
          };
        }
        this.showToast(
          this.type === 'folder' ? 'Folder updated successfully.' : 'Note updated successfully.',
        );
      } else {
        if (this.type === 'folder') {
          await this.notesService.createFolder(this.name, this.currentFolderId);
          this.showToast('Folder created successfully.');
        } else {
          await this.notesService.createNote(this.name, this.content, this.currentFolderId);
          this.showToast('Note created successfully.');
        }
      }
      this.closePopup();
      await this.loadItems();
    } catch (e) {
      console.error(e);
      this.showToast('Unable to save.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  async open(item: Note) {
    if (item.type !== 'folder') {
      this.selectedNote = item;
      return;
    }
    this.spinner.show();
    try {
      this.selectedNote = null;
      this.currentFolderId = item.id!;
      await this.buildBreadcrumb(item.id!);
      this.items = await this.notesService.getItems(this.currentFolderId);
    } finally {
      this.spinner.hide();
    }
  }

  async back() {
    if (!this.breadcrumb.length) {
      return;
    }
    this.spinner.show();
    try {
      this.breadcrumb.pop();
      this.currentFolderId = this.breadcrumb.length
        ? this.breadcrumb[this.breadcrumb.length - 1].id!
        : null;
      this.items = await this.notesService.getItems(this.currentFolderId);
    } finally {
      this.spinner.hide();
    }
  }

  async goToRoot() {
    this.spinner.show();
    try {
      this.currentFolderId = null;
      this.breadcrumb = [];
      this.items = await this.notesService.getItems(null);
    } finally {
      this.spinner.hide();
    }
  }

  async goToBreadcrumb(folder: Note, index: number) {
    this.spinner.show();
    try {
      this.breadcrumb = this.breadcrumb.slice(0, index + 1);
      this.currentFolderId = folder.id!;
      this.items = await this.notesService.getItems(folder.id!);
    } finally {
      this.spinner.hide();
    }
  }

  async delete(item: Note) {
    this.spinner.show();
    try {
      await this.notesService.deleteItem(item.id!);
      if (this.selectedNote?.id === item.id) {
        this.selectedNote = null;
      }
      this.items = await this.notesService.getItems(this.currentFolderId);
      this.showToast('Deleted successfully.');
    } catch (e) {
      console.error(e);
      this.showToast('Unable to delete.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  edit(item: Note) {
    this.popup = true;
    this.editingId = item.id!;
    this.type = item.type;
    this.name = item.name;
    this.content = item.content || '';
  }

  closePopup() {
    this.popup = false;
    this.editingId = null;
    this.type = null;
    this.name = '';
    this.content = '';
  }

  getNoteContent(content: string): SafeHtml {
    const html = (content || '').replace(/&nbsp;/g, ' ');
    return this.sanitizer.bypassSecurityTrustHtml(html);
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
