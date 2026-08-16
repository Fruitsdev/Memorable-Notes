export interface Note {
  id?: string;
  userId: string;
  type: 'folder' | 'note';
  name: string;
  content: string;
  parentId: string | null;
  createdAt?: any;
  updatedAt?: any;
}
