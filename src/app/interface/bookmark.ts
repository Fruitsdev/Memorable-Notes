export interface Bookmark {
  id?: string;
  userId: string;
  url: string;
  website: string;
  title: string;
  description: string;
  image: string;
  favicon: string;
  categoryId: string;
  categoryName: string;
  createdAt?: any;
  updatedAt?: any;
}
