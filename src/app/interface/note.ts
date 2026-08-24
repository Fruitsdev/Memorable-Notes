import { TodoItem } from "./todo-item";

export interface Note {
  id?: string;
  userId: string;
  type: 'folder' | 'note' | 'todo';
  name: string;
  content: string | TodoItem[];
  parentId: string | null;
  createdAt?: any;
  updatedAt?: any;
}
