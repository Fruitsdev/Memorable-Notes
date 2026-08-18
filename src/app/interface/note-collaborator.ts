export interface NoteCollaborator {
  userId: string;
  email: string;
  name: string;
  role: 'viewer' | 'editor';
  addedAt?: any;
}
