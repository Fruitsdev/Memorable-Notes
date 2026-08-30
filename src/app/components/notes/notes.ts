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
import { NoteCollaborator } from '../../interface/note-collaborator';
import { SharedNote } from '../../interface/shared-note';
import { TodoItem } from '../../interface/todo-item';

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
  type: 'folder' | 'note' | 'todo' | null = null;
  todoItems: TodoItem[] = [];
  name = '';
  content = '';
  currentFolderId: string | null = null;
  editingId: string | null = null;
  selectedNote: Note | SharedNote | null = null;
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
  currentUserId = '';
  sharePopup = false;
  shareNote: Note | null = null;
  shareEmail = '';
  shareRole: 'viewer' | 'editor' = 'viewer';
  collaborators: NoteCollaborator[] = [];
  activeView: 'my' | 'shared' = 'my';
  sharedNotes: SharedNote[] = [];
  sharedPeople: { id: string; name: string }[] = [];
  selectedSharedOwner = 'my';
  todoLoading = false;

  constructor(
    private notesService: NotesService,
    private spinner: NgxSpinnerService,
    private sanitizer: DomSanitizer,
    private snackBar: MatSnackBar,
    private auth: Auth,
    private firestore: Firestore,
  ) {}

  async ngOnInit() {
    await this.loadCurrentUser();
    await this.loadItems();
    await this.loadSharedNotes();
  }

  async loadCurrentUser() {
    const user = this.auth.currentUser;
    if (!user) return;
    this.currentUserId = user.uid;
    const ref = doc(this.firestore, 'users', user.uid);
    const snapshot = await getDoc(ref);
    if (snapshot.exists()) {
      const data: any = snapshot.data();
      this.userName = data.user || user.email || 'User';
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
    this.todoItems = [];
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
        const updatedContent =
          this.type === 'todo' ? this.todoItems.filter((todo) => todo.text.trim()) : this.content;

        if (this.type === 'todo' && updatedContent.length === 0) {
          this.showToast('Please add at least one task.', 'error');
          return;
        }

        await this.notesService.updateItem(this.editingId, {
          name: this.name,
          content: updatedContent,
          type: this.type,
        });

        // Update selected item
        if (this.selectedNote?.id === this.editingId) {
          this.selectedNote = {
            ...this.selectedNote,
            name: this.name,
            content: updatedContent,
            type: this.type,
          };
        }

        // Update shared list
        const sharedIndex = this.sharedNotes.findIndex((note) => note.id === this.editingId);

        if (sharedIndex !== -1) {
          this.sharedNotes[sharedIndex] = {
            ...this.sharedNotes[sharedIndex],
            name: this.name,
            content: updatedContent,
            type: this.type,
          };

          this.sharedNotes = [...this.sharedNotes];
        }

        this.showToast(
          this.type === 'folder'
            ? 'Folder updated successfully.'
            : this.type === 'todo'
              ? 'To-do list updated successfully.'
              : 'Note updated successfully.',
        );
      } else {
        if (this.type === 'folder') {
          await this.notesService.createFolder(this.name, this.currentFolderId);
          this.showToast('Folder created successfully.');
        } else if (this.type === 'note') {
          await this.notesService.createNote(this.name, this.content, this.currentFolderId);
          this.showToast('Note created successfully.');
        } else if (this.type === 'todo') {
          const validTodos = this.todoItems.filter((todo) => todo.text.trim());
          if (!validTodos.length) {
            this.showToast('Please add at least one task.', 'error');
            return;
          }
          await this.notesService.createTodo(this.name, validTodos, this.currentFolderId);
          this.showToast('To-do list created successfully.');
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
      const latestItem = await this.notesService.getItem(item.id!);

      if (latestItem) {
        this.selectedNote = latestItem;

        const index = this.items.findIndex((existing) => existing.id === latestItem.id);

        if (index !== -1) {
          this.items[index] = latestItem;
          this.items = [...this.items];
        }
      }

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

      // Close currently opened note
      if (this.selectedNote?.id === item.id) {
        this.selectedNote = null;
      }

      // Remove from My Notes
      this.items = this.items.filter((note) => note.id !== item.id);

      // Remove from Shared Notes
      this.sharedNotes = this.sharedNotes.filter((note) => note.id !== item.id);

      this.showToast('Deleted successfully.');
    } catch (e) {
      console.error(e);
      this.showToast('Unable to delete.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  edit(item: Note | SharedNote) {
    if (!this.canEditNote(item)) {
      this.showToast('You do not have permission to edit this item.', 'error');
      return;
    }
    this.popup = true;
    this.editingId = item.id!;
    this.type = item.type;
    this.name = item.name;
    if (item.type === 'todo') {
      this.todoItems = Array.isArray(item.content) ? item.content.map((todo) => ({ ...todo })) : [];
      this.content = '';
    } else {
      this.content = typeof item.content === 'string' ? item.content : '';
      this.todoItems = [];
    }
  }

  closePopup() {
    this.popup = false;
    this.editingId = null;
    this.type = null;
    this.name = '';
    this.content = '';
    this.todoItems = [];
  }

  getNoteContent(content: string): SafeHtml {
    const html = (content || '').replace(/&nbsp;/g, ' ');
    return this.sanitizer.bypassSecurityTrustHtml(html);
  }

  async openShare(note: Note) {
    this.shareNote = note;
    this.shareEmail = '';
    this.shareRole = 'viewer';
    this.sharePopup = true;
    await this.loadCollaborators(note.id!);
  }

  async shareNoteWithUser() {
    if (!this.shareNote?.id) {
      return;
    }
    if (!this.shareEmail.trim()) {
      this.showToast('Please enter an email address.', 'error');
      return;
    }
    try {
      this.spinner.show();
      const user = await this.notesService.findUserByEmail(this.shareEmail);
      if (!user) {
        this.showToast('No registered user found with this email.', 'error');
        return;
      }
      if (user.id === this.currentUserId) {
        this.showToast('You cannot share a note with yourself.', 'error');
        return;
      }
      await this.notesService.addCollaborator(this.shareNote.id, user.id, {
        email: user.email,
        name: user.name || user.email || 'Unknown user',
        role: this.shareRole,
      });
      this.showToast('Note shared successfully.');
      this.shareEmail = '';
      await this.loadCollaborators(this.shareNote.id);
    } catch (e) {
      console.error('SHARING ERROR:', e);
      this.showToast('Unable to share note.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  async loadCollaborators(noteId: string) {
    try {
      this.collaborators = await this.notesService.getCollaborators(noteId);
    } catch (e) {
      console.error(e);
      this.showToast('Unable to load collaborators.', 'error');
    }
  }

  async removeCollaborator(collaboratorId: string) {
    if (!this.shareNote?.id) {
      return;
    }
    try {
      await this.notesService.removeCollaborator(this.shareNote.id, collaboratorId);
      this.collaborators = this.collaborators.filter((user) => user.userId !== collaboratorId);
      this.showToast('Collaborator removed.');
    } catch (e) {
      console.error(e);
      this.showToast('Unable to remove collaborator.', 'error');
    }
  }

  async showSharedNotes() {
    this.activeView = 'shared';
    this.selectedSharedOwner = 'all';
    this.selectedNote = null;

    this.spinner.show();

    try {
      this.sharedNotes = await this.notesService.getSharedNotes();
      this.buildSharedPeople();
    } catch (e) {
      console.error(e);
      this.showToast('Unable to load shared notes.', 'error');
    } finally {
      this.spinner.hide();
    }
  }

  showMyNotes() {
    this.activeView = 'my';
    this.selectedSharedOwner = 'my';
    this.selectedNote = null;
  }

  openSharedNote(note: SharedNote) {
    this.selectedNote = note;
  }

  canEditSelectedNote(): boolean {
    if (!this.selectedNote) {
      return false;
    }
    // Owner
    if (this.selectedNote.userId === this.currentUserId) {
      return true;
    }
    // Shared editor
    if ('permission' in this.selectedNote && this.selectedNote.permission === 'editor') {
      return true;
    }
    return false;
  }

  isNoteOwner(note: Note | SharedNote | null): boolean {
    if (!note) {
      return false;
    }
    return note.userId === this.currentUserId;
  }

  canEditNote(note: Note | SharedNote): boolean {
    if (note.userId === this.currentUserId) {
      return true;
    }

    if ('permission' in note && note.permission === 'editor') {
      return true;
    }

    return false;
  }

  get filteredSharedNotes(): SharedNote[] {
    if (this.selectedSharedOwner === 'all') {
      return this.sharedNotes;
    }
    if (this.selectedSharedOwner === 'my') {
      return [];
    }
    return this.sharedNotes.filter((note) => note.userId === this.selectedSharedOwner);
  }

  async loadSharedNotes() {
    try {
      this.sharedNotes = await this.notesService.getSharedNotes();
      this.buildSharedPeople();
    } catch (e) {
      console.error(e);
    }
  }

  async selectNoteView(value: string) {
    this.selectedNote = null;
    this.selectedSharedOwner = value;
    if (value === 'my') {
      this.activeView = 'my';
      this.currentFolderId = null;
      this.breadcrumb = [];
      await this.loadItems();
      return;
    }
    this.activeView = 'shared';
    if (value === 'all') {
      return;
    }
  }

  buildSharedPeople() {
    const people = new Map<string, string>();
    for (const note of this.sharedNotes) {
      if (!note.userId) {
        continue;
      }
      const name = note.ownerName?.trim() || note.ownerEmail?.trim() || 'Unknown user';
      people.set(note.userId, name);
    }
    this.sharedPeople = Array.from(people.entries()).map(([id, name]) => ({
      id,
      name,
    }));
  }

  addTodoItem() {
    this.todoItems.push({
      id: crypto.randomUUID(),
      text: '',
      completed: false,
    });
  }

  removeTodoItem(index: number) {
    this.todoItems.splice(index, 1);
  }

  toggleTodoItem(index: number) {
    this.todoItems[index].completed = !this.todoItems[index].completed;
  }

  selectTodoType() {
    this.type = 'todo';
    this.todoItems = [
      {
        id: crypto.randomUUID(),
        text: '',
        completed: false,
      },
    ];
  }

  getTodoItems(content: string | TodoItem[]): TodoItem[] {
    if (Array.isArray(content)) {
      return content;
    }
    return [];
  }

  async toggleSelectedTodo(todo: TodoItem, event: Event) {
    if (!this.selectedNote?.id) {
      return;
    }

    if (!this.canEditSelectedNote()) {
      return;
    }

    const checkbox = event.target as HTMLInputElement;

    const todos = this.getTodoItems(this.selectedNote.content).map((item) => ({
      ...item,
    }));

    const target = todos.find((item) => item.id === todo.id);

    if (!target) {
      return;
    }

    target.completed = checkbox.checked;

    this.todoLoading = true;

    try {
      await this.notesService.updateItem(this.selectedNote.id, {
        content: todos,
      });

      // Update selected item
      this.selectedNote = {
        ...this.selectedNote,
        content: todos,
      };

      // Update current items array
      const itemIndex = this.items.findIndex((item) => item.id === this.selectedNote?.id);

      if (itemIndex !== -1) {
        this.items[itemIndex] = {
          ...this.items[itemIndex],
          content: todos,
        };

        this.items = [...this.items];
      }

      // Update shared items array
      const sharedIndex = this.sharedNotes.findIndex((note) => note.id === this.selectedNote?.id);

      if (sharedIndex !== -1) {
        this.sharedNotes[sharedIndex] = {
          ...this.sharedNotes[sharedIndex],
          content: todos,
        };

        this.sharedNotes = [...this.sharedNotes];
      }
    } catch (e) {
      console.error(e);

      // Restore checkbox if Firestore update fails
      checkbox.checked = !checkbox.checked;

      this.showToast('Unable to update task.', 'error');
    } finally {
      this.todoLoading = false;
    }
  }

  getSelectedSharedOwnerName(): string {
    const person = this.sharedPeople.find((person) => person.id === this.selectedSharedOwner);
    return person?.name || 'Shared Notes';
  }

  openCreation(type: 'folder' | 'note' | 'todo') {
    this.popup = true;
    this.editingId = null;

    this.type = type;

    this.name = '';
    this.content = '';
    this.todoItems = [];

    if (type === 'todo') {
      this.todoItems = [
        {
          id: crypto.randomUUID(),
          text: '',
          completed: false,
        },
      ];
    }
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
